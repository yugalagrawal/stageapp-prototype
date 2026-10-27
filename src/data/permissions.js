// Mock first-launch permission state — resets on reload (like the session).
let state = { done: false, results: {} } // results: { [id]: 'granted' | 'denied' }

export const permissionsDone = () => state.done
export const getPermissionResults = () => state.results
export const setPermissionResult = (id, value) => { state.results = { ...state.results, [id]: value } }
export const finishPermissions = () => { state.done = true }
export const resetPermissions = () => { state = { done: false, results: {} } }
