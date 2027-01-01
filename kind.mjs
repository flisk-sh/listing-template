// What is special about this list. Everything else is in kit/, which is the same in every list and is never changed here.
export const KIND = {
  id: 'lists', // the folder docs/lists/ and the file /lists.json
  one: 'list',
  title: 'Awesome Flisk Lists',
  name: 'Lists', // short, for the top of the page
  headline: 'Lists worth opening.',
  lede: 'Hand-picked lists for people who build with AI.',
  about: 'This is the sample of the template. Each entry is one small file, and the numbers come from Flisk Ranker.',
  repo: 'flisk-sh/listing-template',
  site: 'https://list.example.com',
  icon: 'ranker', // a name from flisk-sh/flisk-emoji, apps/small
  care: 'A list from outside Flisk has its own rules. Read them before you add something to it.',
  // The filters of the page and the chapters of the README, in this order. Groups with by: 'flisk' are for our own.
  groups: [
    { title: 'For Claude', by: 'flisk' },
    { title: 'For developers', by: 'flisk' },
    { title: 'Community lists', by: 'community', about: 'Made by people outside Flisk.' },
  ],
  // Fields only this list has: name -> [is it right?, what to write]
  fields: {},
  // What to show of them: short words become a pill, a sentence gets a line of its own
  facts: () => [],
  // A white button on an entry, such as Play for a game. Leave it out, or answer '' for no button: the whole row is a link anyway
  // button: (e) => (e.group === 'Games' ? 'Play' : 'Open'),
  // add: the page "Add yours" leads to, when the entries are kept somewhere else than docs/<id>/
  // start: HTML of a box above the list
};
