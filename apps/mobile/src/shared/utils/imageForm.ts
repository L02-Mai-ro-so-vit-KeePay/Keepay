/** Form multipart chứa một ảnh JPEG ở field "file", đúng dạng server nhận. */
export function imageForm(localUri: string, name: string): FormData {
  const form = new FormData();
  // React Native nhận object {uri, name, type} làm file trong FormData.
  form.append('file', { uri: localUri, name, type: 'image/jpeg' } as unknown as Blob);
  return form;
}

export const IMAGE_UPLOAD = {
  headers: { 'Content-Type': 'multipart/form-data' },
  timeout: 60_000,
};
