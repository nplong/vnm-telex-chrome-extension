const radios = document.querySelectorAll('input[name="mode"]');

chrome.storage.sync.get('appearanceMode', (data) => {
  const mode = data.appearanceMode || 'center';
  for (const radio of radios) {
    if (radio.value === mode) {
      radio.checked = true;
      break;
    }
  }
});

for (const radio of radios) {
  radio.addEventListener('change', () => {
    if (radio.checked) {
      chrome.storage.sync.set({ appearanceMode: radio.value });
    }
  });
}
