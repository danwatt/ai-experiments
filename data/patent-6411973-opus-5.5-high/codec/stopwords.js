// Non-search words. US 5,153,831: "Prepositions, conjunctions, common verbs
// and other words that are extremely common are not search words." US 6,411,973
// gives the example "the meek shall inherit the earth", where only meek,
// inherit and earth are searched. The patents do not print the list; this one
// is ours: English function words plus the KJV's archaic pronouns and verb forms.
// Matched case-insensitively, so "And" and "AND" are direct-coded too.
export const STOP = new Set(`
a an the
and but or nor for yet so that if because as than then when while whether lest neither either both also
of to in into unto upon on with by from at out up over under against before after among about through
without within toward towards above between down off until till beside
i me my mine myself we us our ours ourselves thou thee thy thine thyself ye you your yours yourselves
he him his himself she her hers herself it its itself they them their theirs themselves
this these those which who whom whose what whatsoever whosoever whoso
be is am are was were been being art hast hath has have had do doth dost did didst done
shall shalt will wilt would wouldest should shouldest may mayest might can canst could couldest must let
not no there here all every any even now thus therefore wherefore very more yea nay o oh
`.trim().split(/\s+/));
