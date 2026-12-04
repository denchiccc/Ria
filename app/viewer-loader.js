// Authentication and the library must not wait for the 3D module graph.
let viewer = null, pending = null;
export function loadViewer() {
  if (!pending) pending = import('./app.js').then(module => viewer = module).catch(error => {
    pending = null;
    throw error;
  });
  return pending;
}
export function clearModel() { viewer?.clearModel(); }
export async function applyModelTextures(...args) {
  return (await loadViewer()).applyModelTextures(...args);
}
