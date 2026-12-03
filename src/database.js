const endpoint = '/api/grove';

async function request(path, options) {
  const response = await fetch(endpoint + path, options);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error ?? 'The grove database is unavailable.');
  }
  return response;
}

export const readGrove = async () => (await request('')).json();
const put = (path, data) => request(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
export const writeGrove = tasks => put('', { tasks });
export const writeRegion = region => put('/settings', { region });
export const importGrove = async file => (await request('/import', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file })).json();
export const downloadGrove = async () => {
  const data = await (await request('/export')).blob();
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'grove.db';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
