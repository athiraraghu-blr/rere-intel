import { request, get } from './client.js';

/** POST /api/returns/upload — multipart upload, field name "file". */
export function uploadReturnsFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  return request('/returns/upload', { method: 'POST', formData });
}

/** GET /api/upload/{job_id}/status */
export function getUploadStatus(jobId) {
  return get(`/upload/${encodeURIComponent(jobId)}/status`);
}
