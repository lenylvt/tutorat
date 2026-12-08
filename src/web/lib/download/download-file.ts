/** Hands a file made in the page to the browser, which saves it or offers to open it. */
export function downloadFile(file: Blob, fileName: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = url;

  link.download = fileName;

  link.click();

  // The download starts from the click; the address can go once that task is over.
  window.setTimeout(() => URL.revokeObjectURL(url));
}
