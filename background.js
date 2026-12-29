const extension = globalThis.browser || chrome;
const menu = extension.menus || extension.contextMenus;

extension.action.onClicked.addListener(() => {
  extension.tabs.create({url: 'https://x.com/'});
});

extension.runtime.onInstalled.addListener(async () => {
  await menu.removeAll();
  menu.create({id: 'filter-settings', title: 'Filter settings', contexts: ['action']});
});

menu.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== 'filter-settings') return;
  const url = new URL(extension.runtime.getURL('popup.html'));
  if (Number.isInteger(tab?.id)) url.searchParams.set('source', tab.id);
  extension.tabs.create({url: url.href});
});
