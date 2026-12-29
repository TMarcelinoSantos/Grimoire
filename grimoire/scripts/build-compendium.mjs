// Downloads the free D&D rules (SRD 5.1, CC BY 4.0) and writes them as ready-to-show articles in
// src/data/compendium. Run with: node scripts/build-compendium.mjs
import { writeFile } from 'node:fs/promises'

const SOURCE =
  'https://raw.githubusercontent.com/5e-bits/5e-database/a6212beb4b278917c2cff41c2b04c4ef4f3e0d6f/src/2014/en/5e-SRD-'
const load = async (name) => {
  const response = await fetch(`${SOURCE}${name}.json`)
  if (!response.ok) throw new Error(`${name}: ${response.status}`)
  return response.json()
}
const FILES = `Spells Monsters Equipment Magic-Items Classes Subclasses Levels Features Races Subraces Traits Rules
  Rule-Sections Conditions Ability-Scores Skills Weapon-Properties Damage-Types Magic-Schools Languages Alignments
  Backgrounds Feats`.split(/\s+/)
const SRD = Object.fromEntries(await Promise.all(FILES.map(async (f) => [f, await load(f)])))

// ---------- text ----------
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inline = (text) =>
  escape(text)
    .replace(/--/g, '—')
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong>$1</strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(\S(?:[^*]*?\S)?)\*(?!\w)/g, '$1<em>$2</em>')
const table = (head, rows) =>
  `<table>${head ? `<thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead>` : ''}<tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('')}</tbody></table>`
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`
const h3 = (text) => `<h3>${text}</h3>`

const RULED = /^\|?[\s:|-]*-[\s:|-]*\|?$/ // the |---|---| line under a table's heading
const cells = (line) => line.replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim()))
/** The source writes one paragraph, list item or table row per line. */
function html(text) {
  const lines = [text ?? []].flat().join('\n').split('\n').map((l) => l.trim()).filter(Boolean)
  let out = ''
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const heading = line.match(/^(#+)\s+(.*)/)
    if (heading) {
      const level = Math.min(5, Math.max(3, heading[1].length))
      out += `<h${level}>${inline(heading[2])}</h${level}>`
    } else if (line.startsWith('|')) {
      const rows = [line]
      while (lines[i + 1]?.startsWith('|')) rows.push(lines[++i])
      const headed = rows.length > 1 && RULED.test(rows[1])
      out += table(headed ? cells(rows[0]) : null, rows.slice(headed ? 2 : 0).filter((r) => !RULED.test(r)).map(cells))
    } else if (/^[-*•] /.test(line)) {
      const items = [line]
      while (/^[-*•] /.test(lines[i + 1] ?? '')) items.push(lines[++i])
      out += list(items.map((l) => inline(l.slice(2))))
    } else out += `<p>${inline(line)}</p>`
  }
  return out
}

// ---------- links ----------
const slug = (text) => text.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const link = (kind, id, text) => `<a href="/compendium/${kind}/${id}">${escape(text)}</a>`
const refs = (kind, list) => list.map((r) => link(kind, r.index, r.name)).join(', ')
const spellIds = new Map(SRD.Spells.map((s) => [s.name.toLowerCase(), s.index]))
const spellNames = [...spellIds.keys()].sort((a, b) => b.length - a.length).map((n) => escape(n)).join('|')
const spellLink = (name) => {
  const id = spellIds.get(name.toLowerCase().replace(/&quot;/g, '"').replace(/&#39;/g, "'"))
  return id ? `<a href="/compendium/spells/${id}">${name}</a>` : name
}
const CAST = new RegExp(`\\b(casts?|casting)( the| a| an)? (${spellNames})\\b|\\b(${spellNames})(?= spells?\\b)`, 'gi')
const CONDITION = new RegExp(`\\b(${SRD.Conditions.map((c) => c.name).join('|')})\\b`, 'gi')

/** Links conditions and spells the first time the text names them, leaving tags and existing links alone. */
function linked(markup, self) {
  const seen = new Set([self])
  const once = (id, text, whole = text) => {
    if (seen.has(id)) return whole
    seen.add(id)
    return whole.replace(text, `<a href="/compendium/${id}">${text}</a>`)
  }
  let skip = 0
  return markup
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (part.startsWith('<')) {
        if (/^<(a|h\d)\b/.test(part)) skip++
        if (/^<\/(a|h\d)>/.test(part)) skip--
        return part
      }
      if (skip) return part
      return part
        .replace(CAST, (whole, _verb, _the, cast, named) => {
          const name = cast ?? named
          return once(`spells/${spellIds.get(name.toLowerCase())}`, name, whole)
        })
        .split(/(<a .*?<\/a>)/)
        .map((p) => (p.startsWith('<a ') ? p : p.replace(CONDITION, (c) => once(`conditions/${c.toLowerCase()}`, c))))
        .join('')
    })
    .join('')
}
/** "1st level (4 slots): bless, bane" in a monster's spellcasting: every name after the colon is a spell. */
const spellLists = (markup) =>
  markup.replace(/(?<=<(?:li|p)>[^<:]{0,60}: )[^<]+/g, (names) =>
    names.split(', ').map((n) => n.replace(/^[^(*]*[^(*\s]/, spellLink)).join(', '),
  )

// ---------- articles ----------
const signed = (n) => (n < 0 ? `−${-n}` : `+${n}`)
const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)
const human = (key) => capital(key.replace(/_/g, ' '))
const cost = (c) => `${c.quantity.toLocaleString('en')} ${c.unit}`
/** Facts keep only the rows that say something. Values are markup. */
const article = (id, name, sub, facts, markup) => ({
  id,
  name,
  sub,
  facts: facts.filter(([, value]) => value !== undefined && value !== null && value !== false && value !== ''),
  html: markup,
})

const spells = SRD.Spells.map((s) => {
  const dice = s.damage?.[0]
  const start = Object.values(dice?.damage_at_slot_level ?? dice?.damage_at_character_level ?? {})[0]
  return article(
    s.index,
    s.name,
    `${s.level ? `${ordinal(s.level)}-level ${s.school.name.toLowerCase()}` : `${s.school.name} cantrip`}${s.ritual ? ' (ritual)' : ''}`,
    [
      ['Casting time', escape(s.casting_time)],
      ['Range', escape(s.range)],
      ['Duration', escape(s.concentration ? `${s.duration}, concentration` : s.duration)],
      ['Components', s.components.join(', ')],
      ['Attack', s.attack_type && capital(s.attack_type)],
      ['Saving throw', s.dc && s.dc.dc_type.name],
      ['Damage', start && `${start} ${dice.damage_type?.name.toLowerCase() ?? ''}`.trim()],
      ['Classes', refs('classes', s.classes)],
    ],
    (s.material ? `<p><em>Material: ${inline(s.material)}</em></p>` : '') +
      html(s.desc) +
      (s.higher_level?.length ? html(['**At higher levels.** ' + s.higher_level[0], ...s.higher_level.slice(1)]) : ''),
  )
})

const ABILITIES = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']
const usage = (u) => {
  if (!u) return ''
  if (u.type === 'recharge on roll') return ` (Recharge ${u.min_value === 6 ? 6 : `${u.min_value}–6`})`
  if (u.type === 'recharge after rest') return ` (Recharges after a ${u.rest_types.join(' or ')} rest)`
  return u.times ? ` (${u.times}/${u.type === 'per day' ? 'day' : u.type.replace('per ', '')})` : ''
}
const entries = (title, list) =>
  list?.length
    ? h3(title) +
      list
        .map((a) => {
          const name = /\((Recharge|\d+\/)/.test(a.name) ? a.name : a.name + usage(a.usage)
          const text = html(`**${name}.** ${a.desc}`)
          return /spellcasting/i.test(a.name) ? spellLists(text) : text
        })
        .join('')
    : ''
const monsters = SRD.Monsters.map((m) => {
  const bonuses = (prefix) =>
    m.proficiencies
      .filter((p) => p.proficiency.name.startsWith(prefix))
      .map((p) => `${p.proficiency.name.slice(prefix.length)} ${signed(p.value)}`)
      .join(', ')
  const { hover, ...speed } = m.speed
  const armour = m.armor_class
    .map((a) => {
      const why = a.armor?.map((x) => x.name.toLowerCase()).join(', ') ?? a.spell?.name.toLowerCase() ?? a.condition?.name.toLowerCase()
      return a.value + (why ? ` (${why})` : a.type === 'natural' ? ' (natural)' : '')
    })
    .join(', ')
  return article(
    m.index,
    m.name,
    `${m.size} ${m.type}${m.subtype ? ` (${m.subtype})` : ''}, ${m.alignment}`,
    [
      ['Challenge', `${{ 0.125: '1/8', 0.25: '1/4', 0.5: '1/2' }[m.challenge_rating] ?? m.challenge_rating} (${m.xp.toLocaleString('en')} XP)`],
      ['Armour class', escape(armour)],
      ['Hit points', `${m.hit_points} (${m.hit_points_roll})`],
      ['Speed', Object.entries(speed).map(([k, v]) => (k === 'walk' ? v : `${k} ${v}`)).join(', ') + (hover ? ' (hover)' : '')],
      ['Saving throws', bonuses('Saving Throw: ')],
      ['Skills', bonuses('Skill: ')],
      ['Vulnerable to', escape(m.damage_vulnerabilities.join('; '))],
      ['Resists', escape(m.damage_resistances.join('; '))],
      ['Immune to', [escape(m.damage_immunities.join('; ')), refs('conditions', m.condition_immunities)].filter(Boolean).join('; ')],
      ['Senses', escape(Object.entries(m.senses).map(([k, v]) => `${k.replace(/_/g, ' ')} ${v}`).join(', '))],
      ['Languages', escape(m.languages)],
    ],
    table(
      ABILITIES.map((a) => capital(a.slice(0, 3))),
      [ABILITIES.map((a) => `${m[a]} (${signed(Math.floor((m[a] - 10) / 2))})`)],
    ) +
      html(m.desc) +
      entries('Traits', m.special_abilities) +
      entries('Actions', m.actions) +
      entries('Reactions', m.reactions) +
      entries('Legendary actions', m.legendary_actions),
  )
})

const equipment = SRD.Equipment.map((e) => {
  const hit = (d) => d && `${d.damage_dice} ${d.damage_type.name.toLowerCase()}`
  const ac = e.armor_class
  return article(
    e.index,
    e.name,
    e.category_range
      ? `${capital(e.category_range.toLowerCase())} weapon`
      : e.armor_category
        ? e.armor_category === 'Shield' ? 'Shield' : `${e.armor_category} armour`
        : (e.gear_category?.name ?? e.tool_category ?? e.vehicle_category ?? e.equipment_category.name),
    [
      ['Cost', cost(e.cost)],
      ['Weight', e.weight && `${e.weight} lb.`],
      ['Damage', hit(e.damage)],
      ['Two-handed damage', hit(e.two_handed_damage)],
      ['Range', e.range?.long && `${e.range.normal}/${e.range.long} ft.`],
      ['Thrown range', e.throw_range && `${e.throw_range.normal}/${e.throw_range.long} ft.`],
      ['Properties', e.properties && refs('rules', e.properties)],
      ['Armour class', ac && `${e.armor_category === 'Shield' ? '+' : ''}${ac.base}${ac.dex_bonus ? ` + Dex${ac.max_bonus ? ` (max ${ac.max_bonus})` : ''}` : ''}`],
      ['Strength needed', e.str_minimum],
      ['Stealth', e.stealth_disadvantage && 'Disadvantage'],
      ['Speed', e.speed && `${e.speed.quantity} ${e.speed.unit}`],
      ['Capacity', e.capacity && escape(e.capacity)],
    ],
    html(e.desc) +
      html(e.special) +
      (e.contents?.length ? h3('Contents') + list(e.contents.map((c) => `${c.quantity} × ${link('equipment', c.item.index, c.item.name)}`)) : ''),
  )
})

const magicItems = SRD['Magic-Items'].map((i) =>
  article(i.index, i.name, i.desc[0].replace(/\*/g, ''), [], html(i.desc.slice(1)) + (i.variants.length ? h3('Kinds') + list(i.variants.map((v) => link('magic-items', v.index, v.name))) : '')),
)

/** Features in level order. Options such as fighting styles go under the feature that offers them. */
function features(all) {
  const names = new Set()
  const main = all.filter((f) => !f.parent && !names.has(f.name) && names.add(f.name)).sort((a, b) => a.level - b.level)
  return main
    .map((f) => {
      const options = all.filter((o) => o.parent?.index === f.index)
      return `<h4>${escape(f.name)}</h4><p><em>Level ${f.level}</em></p>${html(f.desc)}${options.map((o) => `<h5>${escape(o.name.replace(/^[^:]+: /, ''))}</h5>${html(o.desc)}`).join('')}`
    })
    .join('')
}
const classes = SRD.Classes.flatMap((c) => {
  const levels = SRD.Levels.filter((l) => l.class.index === c.index && !l.subclass).sort((a, b) => a.level - b.level)
  const own = SRD.Features.filter((f) => f.class.index === c.index)
  // Figures that grow with level, such as rage uses or sneak attack dice; the ones that never change say nothing.
  const figure = (v) => (v && typeof v === 'object' ? (v.dice_count ? `${v.dice_count}d${v.dice_value}` : '') : v === true ? 'Yes' : v || '–')
  const grows = Object.keys(levels[0].class_specific ?? {}).filter((k) => new Set(levels.map((l) => figure(l.class_specific[k]))).size > 1)
  const slots = Object.keys(levels.at(-1).spellcasting ?? {}).filter((k) => levels.some((l) => l.spellcasting?.[k]))
  const known = SRD.Spells.filter((s) => s.classes.some((x) => x.index === c.index))
  const proficient = c.proficiencies.filter((p) => !p.name.startsWith('Saving Throw')).map((p) => p.name).join(', ')
  return [
    article(
      c.index,
      c.name,
      'Class',
      [
        ['Hit die', `d${c.hit_die}`],
        ['Saving throws', c.saving_throws.map((s) => s.name).join(', ')],
        ['Proficiencies', escape(proficient)],
        ['Choices', c.proficiency_choices.map((p) => escape(p.desc)).join('; ')],
        ['Subclass', refs('classes', c.subclasses)],
      ],
      h3('Starting equipment') +
        list([
          ...c.starting_equipment.map((e) => `${e.quantity} × ${link('equipment', e.equipment.index, e.equipment.name)}`),
          ...c.starting_equipment_options.map((o) => inline(o.desc)),
        ]) +
        h3('Levels') +
        table(
          ['Level', 'Bonus', 'Features', ...grows.map((k) => human(k))],
          levels.map((l) => [l.level, signed(l.prof_bonus), escape(l.features.map((f) => f.name).join(', ')) || '–', ...grows.map((k) => figure(l.class_specific[k]))]),
        ) +
        (slots.length
          ? h3('Spells by level') +
            table(
              ['Level', ...slots.map((k) => (k.startsWith('spell_slots') ? ordinal(+k.slice(-1)) : human(k)))],
              levels.map((l) => [l.level, ...slots.map((k) => l.spellcasting?.[k] || '–')]),
            )
          : '') +
        h3('Features') +
        features(own.filter((f) => !f.subclass)) +
        (known.length
          ? h3('Spell list') +
            [...new Set(known.map((s) => s.level))]
              .sort((a, b) => a - b)
              .map((n) => `<p><strong>${n ? `${ordinal(n)} level` : 'Cantrips'}.</strong> ${refs('spells', known.filter((s) => s.level === n))}</p>`)
              .join('')
          : ''),
    ),
    ...SRD.Subclasses.filter((s) => s.class.index === c.index).map((s) =>
      article(
        s.index,
        s.name,
        `${c.name} subclass, ${s.subclass_flavor}`,
        [['Class', link('classes', c.index, c.name)]],
        html(s.desc) +
          (s.spells?.length
            ? h3('Spells') +
              table(
                ['Gained at', 'Spell'],
                s.spells.map((x) => [x.prerequisites.map((p) => escape(p.name)).join(', '), link('spells', x.spell.index, x.spell.name)]),
              )
            : '') +
          h3('Features') +
          features(own.filter((f) => f.subclass?.index === s.index)),
      ),
    ),
  ]
})

const bonuses = (r) => r.ability_bonuses.map((b) => `${b.ability_score.name} ${signed(b.bonus)}`).join(', ')
const traits = (list) =>
  list
    .map(({ index }) => {
      const t = SRD.Traits.find((x) => x.index === index)
      const kinds = SRD.Traits.filter((x) => x.parent?.index === index && x.trait_specific?.breath_weapon)
      return `<h4>${escape(t.name)}</h4>${html(t.desc)}${
        kinds.length
          ? table(
              ['Dragon', 'Damage', 'Breath', 'Save'],
              kinds.map(({ name, trait_specific: { damage_type, breath_weapon: b } }) => [
                name.match(/\((.+)\)/)[1],
                damage_type.name,
                `${b.area_of_effect.size} ft. ${b.area_of_effect.type}`,
                b.dc.dc_type.name,
              ]),
            )
          : ''
      }`
    })
    .join('')
const races = SRD.Races.flatMap((r) => [
  article(
    r.index,
    r.name,
    'Race',
    [
      ['Abilities', bonuses(r)],
      ['Size', r.size],
      ['Speed', `${r.speed} ft.`],
      ['Languages', refs('rules', r.languages)],
      ['Subrace', refs('races', r.subraces)],
    ],
    html([`**Age.** ${r.age}`, `**Alignment.** ${r.alignment}`, `**Size.** ${r.size_description}`, `**Languages.** ${r.language_desc}`]) +
      (r.traits.length ? h3('Traits') + traits(r.traits) : ''),
  ),
  ...SRD.Subraces.filter((s) => s.race.index === r.index).map((s) =>
    article(s.index, s.name, `${r.name} subrace`, [['Race', link('races', r.index, r.name)], ['Abilities', bonuses(s)]], html(s.desc) + h3('Traits') + traits(s.racial_traits)),
  ),
])

const untitled = (desc) => desc.replace(/^#+ .*\n*/, '')
const rules = [
  ...SRD.Rules.flatMap((chapter) => [
    article(chapter.index, chapter.name, 'Chapter', [], html(untitled(chapter.desc)) + h3('In this chapter') + list(chapter.subsections.map((s) => link('rules', s.index, s.name)))),
    ...chapter.subsections.map(({ index }) => {
      const s = SRD['Rule-Sections'].find((x) => x.index === index)
      return article(s.index, s.name, chapter.name, [], html(untitled(s.desc)))
    }),
  ]),
  ...SRD['Ability-Scores'].map((a) => article(a.index, a.full_name, 'Ability score', [['Skills', refs('rules', a.skills)]], html(a.desc))),
  ...SRD.Skills.map((s) => article(s.index, s.name, 'Skill', [['Ability', link('rules', s.ability_score.index, s.ability_score.name)]], html(s.desc))),
  ...SRD['Weapon-Properties'].map((p) => article(p.index, p.name, 'Weapon property', [], html(p.desc))),
  ...SRD['Damage-Types'].map((d) => article(d.index, d.name, 'Damage type', [], html(d.desc))),
  ...SRD['Magic-Schools'].map((s) => article(s.index, s.name, 'School of magic', [], html(s.desc))),
  ...SRD.Languages.map((l) =>
    article(l.index, l.name, `${l.type} language`, [['Spoken by', escape(l.typical_speakers.join(', '))], ['Script', l.script]], html(l.desc)),
  ),
  ...SRD.Alignments.map((a) => article(a.index, a.name, 'Alignment', [], html(a.desc))),
  ...SRD.Backgrounds.map((b) =>
    article(b.index, b.name, 'Background', [['Skills', b.starting_proficiencies.map((p) => p.name.replace('Skill: ', '')).join(', ')], ['Gold', cost(b.starting_gold)]], h3(escape(b.feature.name)) + html(b.feature.desc)),
  ),
  ...SRD.Feats.map((f) => article(f.index, f.name, 'Feat', [['Needs', f.prerequisites.map((p) => `${p.ability_score.name} ${p.minimum_score}`).join(', ')]], html(f.desc))),
]
const conditions = SRD.Conditions.map((c) => article(c.index, c.name, 'Condition', [], html(c.desc)))

// ---------- output ----------
const KINDS = { spells, monsters, equipment, 'magic-items': magicItems, classes, races, rules, conditions }
const ids = new Set()
for (const [kind, list] of Object.entries(KINDS))
  for (const a of list) {
    if (ids.has(`${kind}/${a.id}`)) throw new Error(`Two articles are called ${kind}/${a.id}`)
    ids.add(`${kind}/${a.id}`)
    if (slug(a.id) !== a.id) throw new Error(`Odd id: ${a.id}`)
    a.html = linked(a.html, `${kind}/${a.id}`)
  }
for (const [kind, list] of Object.entries(KINDS)) {
  const broken = [...JSON.stringify(list).matchAll(/\/compendium\/([a-z0-9/-]+)/g)].map((m) => m[1]).filter((id) => !ids.has(id))
  if (broken.length) throw new Error(`${kind} has broken links: ${[...new Set(broken)].slice(0, 10).join(', ')}`)
  await writeFile(new URL(`../src/data/compendium/${kind}.json`, import.meta.url), JSON.stringify(list, null, 0).replaceAll('},{"id"', '},\n{"id"') + '\n')
  console.log(kind, list.length)
}
