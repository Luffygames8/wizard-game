/** One player-facing sentence for what each ending changes, by thread and ending (read by the interface's "what changed" note). */
export const OUTCOMES: Record<string, Record<string, string>> = {
  bridge: { toll: 'The new bridge takes a small toll for its own repairs.', free: 'The new bridge is free to all who cross.', name: 'The bridge now carries a name people stop to say.' },
  marget: { key: 'Marget runs the mill now.', rig: 'A rope hoist carries Odo up to his wheel.', boy: 'The mill is training a third miller.' },
  joss: { take: 'Joss keeps the toll on the second hill.', home: 'Joss works at the mill, and can be found there.', own: 'Joss is on the road, by their own choosing.' },
  pies: { feed: 'Pell baked the town through the hungry winter.', sell: 'Pell’s oven stayed alight, and she still trades.', both: 'Pell and the inn’s cook share one oven.' },
  friend: { here: 'Nan dyes cloth by the willows, and can be found there.', buy: 'Nan dyes cloth by the willows, and can be found there.', wren: 'Nan dyes by the willows and learns from Wren.' },
  cures: { nurse: 'Aldous sells honest remedies by the west stone.', work: 'Aldous sells honest remedies by the west stone.', coin: 'Aldous has gone on down the road.' },
  eyes: { tell: 'Bramble trusts you to say what is there.', better: 'Bramble holds on to the second heron.', quiet: 'Bramble has learned how much they can hear.' },
  dog: { up: 'The yellow dog sleeps at the mill.', wake: 'The town keeps a bucket line.', drown: 'The mill’s old sluice is remembered, and works.' },
  field: { ilse: 'Ilse farms Crake’s field.', city: 'Crake’s field is behind a locked gate.', common: 'Crake’s field is common land.' },
  water: { mill: 'Sowerby works at the mill.', maps: 'A true map of the town’s water hangs in the Reeve’s room.', road: 'Sowerby has moved on to honest wages.' },
  school: { stand: 'Hazel keeps the Reeve’s second book, and can be found by the orchard wall.', name: 'Hazel keeps the Reeve’s second book, and can be found by the orchard wall.', send: 'Hazel studies in the city and comes home in summer.' },
  ring: { bread: 'Bread is left at the ward ring again.', write: 'The longest night is written into the town book.', secret: 'The ring is a thing you and Wren keep.' },
};
