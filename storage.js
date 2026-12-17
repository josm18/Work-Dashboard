// A self-hosted installation can supply window.junoProvider before app.js loads.
// Providers return a user with an id, a {data, version} snapshot, and an opaque
// new version from save(). Reject stale writes with code "40001".
function createSupabaseProvider(config) {
  const client = window.supabase.createClient(config.url, config.publishableKey);
  const images = client.storage.from('project-images');
  async function result(request) {
    const { data, error } = await request;
    if (error) throw error;
    return data;
  }
  return {
    async session() { return (await result(client.auth.getSession())).session?.user; },
    listen(callback) {
      client.auth.onAuthStateChange((event, session) => {
        if (['SIGNED_IN','SIGNED_OUT'].includes(event)) setTimeout(() => callback(session?.user), 0);
      });
    },
    login() {
      return result(client.auth.signInWithOAuth({
        provider:'google', options:{redirectTo:location.origin + location.pathname}
      }));
    },
    logout() { return result(client.auth.signOut()); },
    async read(id) {
      const row = await result(client.from('dashboard_state').select('data,updated_at').eq('user_id',id).maybeSingle());
      return {data:row?.data, version:row?.updated_at ?? null};
    },
    async save(snapshot, version) {
      const row = await result(client.rpc('save_dashboard_state', {expected_updated_at:version, new_data:snapshot}));
      return row.updated_at;
    },
    upload(path,file) { return result(images.upload(path,file,{contentType:file.type})); },
    async imageURL(path) { return (await result(images.createSignedUrl(path,3600))).signedUrl; },
    download(path) { return result(images.download(path)); }
  };
}

let provider, pendingKey, saving, retryDelay = 1000, sessionNumber = 0;
let releaseDraft;
// Keep simultaneous tabs from clearing each other's uncommitted changes.
async function claimDraft(prefix, session) {
  const keys=Object.keys(localStorage).filter(key=>key.startsWith(prefix));
  if (!navigator.locks) return keys[0] || prefix+crypto.randomUUID();
  for (const key of [...keys,prefix+crypto.randomUUID()]) {
    const claimed=await new Promise((resolve,reject)=>{
      navigator.locks.request(key,{ifAvailable:true},lock=>{
        if (!lock || session!==sessionNumber) return resolve(false);
        return new Promise(release=>{
          releaseDraft=release;
          resolve(true);
        });
      }).catch(reject);
    });
    if (claimed) return key;
  }
}
function cache(key,value) {
  try {
    localStorage.setItem(key,JSON.stringify(value));
    return true;
  } catch {
    setSyncStatus('Device storage full','#db7057');
    toast('Device storage full. Export a backup before leaving.');
    return false;
  }
}
function saveData() {
  if (unreadableLocal) {
    toast('Existing storage could not be read. Export your work before leaving.');
    return false;
  }
  if (!hasCloudConfig()) return cache('fieldwork-data',data);
  if (!cloudEnabled) return false;
  const cached = cache(pendingKey,{version:cloudVersion,data});
  queueCloudSave();
  return cached;
}
function queueCloudSave(delay=550) {
  if (!cloudEnabled || cloudConflict) return;
  clearTimeout(cloudSaveTimer);
  if (delay<=550) setSyncStatus('Saving…','#ce9941');
  cloudSaveTimer=setTimeout(syncCloudState,delay);
}
async function syncCloudState() {
  if (!cloudEnabled || cloudConflict || saving) return;
  const session=sessionNumber;
  const snapshot=structuredClone(data);
  saving=true;
  try {
    const version=await provider.save(snapshot,cloudVersion);
    if (session!==sessionNumber) return;
    cloudVersion=version;
    retryDelay=1000;
    if (JSON.stringify(snapshot)===JSON.stringify(data)) {
      clearTimeout(cloudSaveTimer);
      localStorage.removeItem(pendingKey);
      setSyncStatus('Synced');
    } else saveData();
  } catch(error) {
    if (session!==sessionNumber) return;
    if (error.code==='40001') {
      cloudConflict={data};
      setSyncStatus('Resolve conflict','#db7057');
      openCloudConflict();
    } else {
      setSyncStatus('Unsynced · retrying','#db7057');
      queueCloudSave(retryDelay);
      retryDelay=Math.min(retryDelay*2,60000);
    }
  } finally {
    if (session===sessionNumber) saving=false;
  }
}
async function changeAccount(user) {
  if (user && cloudUser?.id===user.id && cloudEnabled) return;
  const session=++sessionNumber;
  resetStudio();
  releaseDraft?.();
  pendingKey=null;
  clearTimeout(cloudSaveTimer);
  cloudEnabled=false;
  cloudConflict=null;
  saving=false;
  cloudUser=user;
  cloudVersion=null;
  setAppAccess(false,user?'Loading your dashboard…':'Sign in to open your dashboard.');
  document.querySelectorAll('.modal-backdrop').forEach(el=>el.hidden=true);
  document.getElementById('recordDialog').close();
  for (const id of ['recordDialog','runView','studioView','timer','paperView','notebookView','experimentsView','literatureView','plannerView','insightsView','searchResults']) {
    document.getElementById(id).replaceChildren();
  }
  document.querySelectorAll('form').forEach(form=>form.reset());
  document.getElementById('detailBody').replaceChildren();
  updateProfile();
  if (!user) return;
  try {
    const remote=await provider.read(user.id);
    if (session!==sessionNumber) return;
    const prefix='juno:pending:'+user.id+':';
    const key=await claimDraft(prefix,session);
    if (session!==sessionNumber) return;
    pendingKey=key;
    const draft=JSON.parse(localStorage.getItem(pendingKey));
    if (remote.data && !Array.isArray(remote.data.workspaces)) throw Error('Unrecognized cloud dashboard');
    data=normalizeData(draft?.data || remote.data || structuredClone(initialData));
    cloudVersion=remote.version;
    cloudEnabled=true;
    activeNoteId=null;
    activeWorkspace=data.workspaces[0]?.id;
    openView('home');
    setAppAccess(true);
    if (draft && draft.version!==remote.version && JSON.stringify(draft.data)!==JSON.stringify(remote.data)) {
      cloudConflict={data};
      openCloudConflict();
      setSyncStatus('Resolve conflict','#db7057');
    } else if (draft || !remote.data) saveData();
    else setSyncStatus('Synced');
  } catch(error) {
    console.error(error);
    cloudEnabled=false;
    setAppAccess(false,'Could not load your dashboard. Refresh to retry.');
  }
}
async function initializeCloud() {
  updateProfile();
  if (!hasCloudConfig()) {
    setAppAccess(true);
    setSyncStatus(unreadableLocal?'Storage unreadable · saving paused':'Saved on this device');
    return;
  }
  try {
    setAppAccess(false,'Checking your session…');
    provider=window.junoProvider || createSupabaseProvider(cloudConfig());
    await changeAccount(await provider.session());
    provider.listen(changeAccount);
  } catch {
    setAppAccess(false,'Sign-in unavailable. Refresh to retry.');
  }
}
async function connectGoogle() {
  if (cloudUser) return toast(cloudUser.email || 'Signed in');
  if (!provider) return toast('Cloud connection unavailable');
  try { await provider.login(); } catch { toast('Sign-in failed'); }
}
async function signOut() {
  try { await provider.logout(); await changeAccount(null); }
  catch { toast('Sign-out failed'); }
}
async function loadCloudVersionAfterConflict() {
  if (!confirm('Replace local edits with the cloud copy? Download your local backup first.')) return;
  const session=sessionNumber;
  try {
    const remote=await provider.read(cloudUser.id);
    if (session!==sessionNumber || !remote.data) return;
    data=normalizeData(remote.data);
    cloudVersion=remote.version;
    localStorage.removeItem(pendingKey);
    cloudConflict=null;
    closeCloudConflict();
    openView('home');
    setSyncStatus('Synced');
  } catch { toast('Cloud unavailable. Your edits are still on this device.'); }
}
async function forceCloudSave() {
  if (!confirm('Replace the cloud dashboard with this device’s version?')) return;
  const session=sessionNumber;
  try {
    const remote=await provider.read(cloudUser.id);
    if (session!==sessionNumber) return;
    if (remote.data) downloadJSON({data:remote.data},'before-replacement');
    cloudVersion=remote.version;
    cloudConflict=null;
    closeCloudConflict();
    saveData();
  } catch { toast('Unable to back up the cloud version'); }
}
window.addEventListener('online',()=>{ if (pendingKey && localStorage.getItem(pendingKey)) queueCloudSave(0); });
