# Tely's Star Rail Ultimates

## Finality Leader (preview.48 playtest)

- Character Settings → Combat → Finality is searchable and opens the same Finality editor as the hourglass control in PC/NPC Actor sheet headers.
- Both the Star Rail GM Panel and HSR DM Combat menu (Finality tab) have a combat-scoped leader picker and Force Finality Active. Select any natural PC or NPC combatant; the force toggle bypasses Energy, runs the normal clock and extra turn, holds Chorus after completion, and restores pre-test Energy when turned off. No saved eligibility changes are made by the picker.
- The hourglass control in PC and NPC Actor sheet headers opens Finality settings. Enable eligibility, choose clock portrait and skill icon, adjust portrait X/Y/zoom, preview the animation and enter the Finality Action text. Portrait framing follows the decoded clock aperture and disappears behind the hourglass. The visual is 4 seconds; the original effect audio continues to its full decay.
- In an active encounter, use **Save and make leader** from that control. If only one eligible Actor is present when combat starts, it becomes leader. One leader per combat, separate for every encounter. Set the charging gauge from 0 to 1,000 in the same dialog. The default weakness-based gain is 100 per unique matching attack that reduces Toughness, configurable or manual; allied and enemy factions charge only their own leader.
- The purple-glowing Leader gains a separate circular Finality Skill button. Use the existing Combat HUD Designer to drag or numerically set its size/right/bottom globally. NPCs without a boss bar receive a portrait/HP HUD card; boss leaders use their existing boss HUD. At full charge, the owning player or active GM can activate the skill. The animation is world-synchronized, then a distinct Finality turn appears immediately after the interrupted turn and the configured chat card posts. Complete the Action to resume that turn. A one-cycle (configurable) Chorus status runs until the corresponding initiative boundary returns; no ordinary action or Ultimate charge is consumed.
- Attributed damage from the designated Leader renders a solid element-colored amount with (Contra-Time) overhead and a soft purple glow. This preview adds the presentation and leader lifecycle, **not** a universal damage multiplier, Contra-Break, or automatic enhanced Skill rules. Existing damage values remain unchanged.
- Playtest with a GM and player on the same encounter: assign a PC and a synthetic NPC in turn, grant charge, ensure exactly one bubble and one chat card appear, test the clock’s shrinking portrait and audio, complete the temporary turn, and check damage from both leader and non-leader. Existing Ultimates and combat resources should operate normally outside the brief Finality interrupt.

## Party shadows and optional artwork (preview.38)

Main positions use soft ground-contact shadows instead of reflected image silhouettes. GM-only **Configure slot artwork** provides per-character/per-position shadow visibility, X/Y position, width, height, opacity and blur controls, plus an artwork/shadow drag target. The Outfit Builder can override each main-position shadow or inherit the character's settings.

Every character now has independent **Position 5 · Optional character** artwork with image upload/drop, dragging, wheel zoom, numeric X/Y/scale and flipping. A shortcut below the optional selector opens the GM editor. The optional panel clips its artwork at the boundary and never renders a shadow. Outfits also include a separate optional-position artwork slot; unequipping restores the character's fifth-slot settings. Existing four-position art is preserved.

## Outfit initiative preview (preview.37)

The Outfit Builder previews initiative artwork inside the live tracker's card, with its clipped image layer, character name, initiative number, active-turn pointer/glow and Path frame color. Dragging, zooming and flipping update the same portrait variables used in combat; drag distances are measured against the card rather than the surrounding preview panel. Both normal and enhanced outfit artwork use this preview.

## Outfit artwork profiles (preview.36)

The GM can associate a character's outfit with one Path or enable **Any Path for this character**. Any Path uses the same outfit artwork across Path switches, while uncustomized action icons continue to follow the active Path. Changing a character's profile to Any Path replaces that character's other profiles within the outfit.

The builder fetches configured artwork into its inherited previews: phone pose, all four team-lineup positions, portrait, token, splash, combat HUD, boss HUD, initiative and Messenger. Image browsing/upload and image drops appear above each preview; dragging, zooming, numeric adjustments and flipping customize that slot. Empty slots continue to inherit their settings rather than copying dressed artwork into the underlying build.

An outfit's unlock item must belong to the exact assigned character. Owners select the unlocked outfit from the sheet's **Outfits** control; **Path default** removes its artwork overrides. Removing the required item restores defaults, and clearing the selection prevents the outfit from reactivating when the item returns. No outfit changes stats, resources, equipment or saved default artwork.

## Outfit window opening on Foundry v14 (preview.35)

Fixes the `Cannot set property form` error when opening Outfits or Outfit Builder. Artwork-form selection now uses a separate application field, leaving Foundry's read-only native `form` accessor intact. The DOM and two-client browser fixtures now enforce that getter so the opening failure is covered by regression checks.

## Outfit token defaults (preview.34)

Tokens placed while a costume is equipped now retain the underlying Path token artwork for restoration. Returning to Path default restores the correct normal or active enhanced image, including tokens spawned from the dressed prototype.

## Character Outfits (preview.33)

Open **Outfits** in the character sheet header beside Planars and Change Path. The button uses the supplied outfit icon. Owners can equip their assigned, unlocked outfits or return to **Path default**. Only the GM sees **Outfit Builder** or the creation, assignment and editing controls. A GM must be online to apply owner changes.

The GM creates named outfits, chooses the characters who can wear them, and creates artwork profiles for their individual Paths. Each profile has normal artwork and, when that Path enables Enhanced Stance, an enhanced form. Configure phone pose, cinematic splash, token, actor portrait, combat HUD, initiative and Messenger artwork. Empty fields inherit the Path’s artwork. Skill, Ultimate, Talent and Technique icons inherit that form’s Path settings unless their separate **Custom … icon** boxes are checked. Enhanced cosmetics do not enable a stance or alter its ability rules.

Previews support image-file and Foundry-document drops, file browsing, dragging, wheel zoom, numeric positioning/scaling and flipping. The phone preview renders the actual HSR Phone window with the character’s phone layout, so its artwork can be positioned against the phone. Profile edits are drafts until **Save outfit**. The selector remembers an outfit separately for each Path; switching, importing or returning to the default preserves the Path’s underlying artwork and all character stats, resources, inventory and equipment. Equipped artwork refreshes sheets, sidebars, linked tokens, phones, HUDs, initiative, cinematic playback and the owner’s action macros in their existing hotbar slots.

Optionally drop an inventory Item into **Inventory unlock requirement**, or paste its UUID. Only the character’s own copy with positive quantity unlocks the outfit. Matching uses Foundry Item provenance, never an item name or another party member’s inventory. Losing the last copy relocks the outfit and restores Path artwork; reacquiring it reactivates the saved selection. Clearing the requirement makes the assigned outfit available without an item.

## Player Path selector and GM-only importing (preview.32)

Owners get a **Change Path** sheet control that opens only their character's selectable Paths, artwork preview and switch button. The control remains available before alternate builds are configured, with an empty-state message. Import, source/destination selectors, drag/drop importing, reimport, editing, removal, recovery and permissions controls are only rendered and bound for GMs. Player windows do not load the importer source-sheet list, and management requests are rejected on both the client and the authoritative GM.

The GM retains **Change Path / Import Paths**, **Import / Configure**, and the restricted module-settings importer. Existing GM owner-access and combat permissions still apply.

## Immediate Path artwork and owner hotbars (preview.31)

Changing Paths now redraws the Actors sidebar portrait, open character sheets, linked map tokens, party HUD, detached Skill/Ultimate/Talent/Technique buttons, initiative artwork, and GM panels as soon as the saved build is active. Enhanced token artwork keeps the incoming Path's own normal image for later restoration. Ultimate splash assets follow the new build as well.

The GM reads each character owner's hotbar, including inactive pages and offline owners, and refreshes that character's four Star Rail action macros in place. Their slots and macro identities stay the same; artwork, Ultimate name and action dispatch follow the active build. Ordinary and alternate Ultimate overlays immediately read that Path's saved Energy or counters, with current/maximum Energy in the tooltip. Unrelated macros and other characters' slots are preserved. No character reimport is needed.

## Equipment by character Path (preview.30)

Each build now saves its equipped Light Cone. Import includes the source sheet's selected cone once in the shared inventory, reusing a unique existing copy when available; other source gear stays excluded. Switching equips that Path's cone, removes the previous cone's selection/attunement, and changes its art and automation. Charges, upgrades, currency and all owned items remain shared. None is supported. Deleted cones stay deleted. Builds imported before preview.30 automatically acquire their source cone assignment on the next Path change while preserving their saved stats, resources and Eidolon progress.

Update **Planar Ornaments to 1.0.19** as well. In Planar Relics, choose **Path loadout** to assign a Sphere and Rope to each build. The equipped badges show the configured Path icons and names. Saved sets can coexist, but only the active Path's pieces grant main stats, substats, set bonuses, damage modifiers and party buffs. A relic assigned to both Paths keeps the same upgrades and rolls. Existing unassigned equipment belongs to the original Path until configured.


## Path switch recovery and character sheets (preview.29)

Fixes preview.28's `Actor is not a valid embedded Document within the Actor Document` failure. Each Foundry database operation now receives its own options object, so an embedded Item or scene Token parent cannot leak into character updates, rollback, another character or later imports. If a switch is already interrupted, update and reload, open the affected character's **Change Path / Import Paths**, and click **Restore previous Path**. The existing saved build and linked token art are restored; no reimport is required. Shared inventory and currency are retained. An already-open GM window also shows recovery when its configuration draft is stale; recovery reads the live transaction revision.

Light Cone frames now use the native D&D5e Details identity column even on empty or localized sheets and when Species/Background also appear in inventory. Unknown layouts log their missing host once per sheet root. Character settings, Eidolons, Light Cone descriptions and Multitype use Foundry v14's namespaced template/text APIs.

## Character Path Changer with shared inventory (preview.28)

The GM can open **Change Path / Import Paths** in a character sheet header or **Module Settings → Character Path Changer**. **Import from** chooses an existing character sheet; **Import to** selects the destination, defaulting to the selected character. The source sheet’s assigned HSR **Path and Element are detected automatically**. Import saves an alternate build and preserves the destination’s original build without immediately switching it. Configure each build’s name, art preview, Path/Element and owner availability.

Owners use the sheet’s **Change Path** button, preview a card and apply it. Builds include raw ability scores, proficiencies, class/subclass, background/race, features, spells, HSR abilities, alternate orbs, Eidolons, Memosprite settings, portraits and token art. Each build saves its own current HP, Energy, spell slots, feature charges and Eidolon progress when leaving it; returning does not refill it. The destination keeps its Actor ID, name, ownership, Main Party status and party position.

**Inventory is one live shared collection**, including weapons, equipment, consumables, tools, containers, other inventory types, item quantities/charges, general equipment state and currency. Only the equipped source Light Cone is included; other source inventory is excluded. Item provenance maps feature references to unique matching destination gear; unavailable source inventory links are cleared and listed for GM configuration. No name-only inventory matching or source-sheet spending is used. Class grants, feature references, effect origins and owned-spell links are remapped to the destination.

A GM must be online to apply owner changes. Combat changes are off by default and configurable per character. Finish queued/resolving abilities and dismiss an active summon before switching. Linked map tokens receive the build’s artwork and dimensions while retaining placement and initiative; independent unlinked token Actors are retained. Concurrent stale requests are rejected. Failures restore the previous build; an interrupted change exposes **Restore previous Path** to the GM. Reimport source refreshes an inactive build from its source sheet.

Validation includes round-trip inventory/resources, ownership, reference collisions, partial failure/recovery, GM controls and two-client browser checks. Browser fixtures substitute Foundry persistence; validate additional third-party automation against your world’s configured builds.

## Midi-QOL compatibility (preview.27)

For a D&D5e **6.0.6** world, use **Midi-QOL 14.6.0** and **DAE 14.6.0** on Foundry **14.368 or newer**. The authors publish these through the [Midi-QOL 14.6 manifest](https://gitlab.com/tposney/midi-qol/-/releases/v14.6.0/downloads/module.json) and [DAE 14.6 manifest](https://gitlab.com/tposney/dae/-/releases/v14.6.0/downloads/module.json). The catalog's Midi 14.0 line targets D&D5e 5.x; changing an HSR module cannot make that upstream version support D&D5e 6. D&D5e 5.3.3 worlds retain their Midi/DAE 14.0 integration.

Update **Ultimates to preview.27**, **Memosprites to 1.4.2**, and **Planar Ornaments to 1.0.17** together. Install or update this preview using its existing [preview manifest](https://raw.githubusercontent.com/Telynor/telys-star-rail-ultimates-v2/light-cones-preview/module.json).

Midi 14.6 pre-roll payloads and chat-message UUID workflow lookup now preserve per-attack Elements. Resource and summon attribution waits for a completed, non-aborted workflow and ignores repeated completion notifications. Light Cone attacks/saves and manual combat buffs use the D&D5e 6 roll fields and v14 Active Effect data, while retaining D&D5e 5 paths. Existing party, artwork, summon and actor configuration is retained.

Validation: 314 Node tests, including the official D&D5e 5.3.3/6.0.6 native placement/summoning source tests, plus headless browser and DOM regressions. Compatibility-specific cases cover modern pre-roll payloads, target Energy/Toughness deduplication, multi-part damage attribution, modern roll bonuses and continued legacy behavior. Browser fixtures substitute Foundry persistence; this is not a live-world or full Midi combat certification.

## Party position rules and Element badges (preview.26)

An Item-unlocked character can use any of the five positions, including when the source sheet belongs to the GM. Trial Characters must use **position 5 (Optional Character)**, even when the party also holds their unlocking Item. Dropdowns and Swap slots now support valid moves between the main four and position five without duplicating or removing either member. Preset saves and lineup locks enforce the same rules for players and GMs. The Element image now sits behind the level badge, to the left of the character name and Path.

## Party presets, optional companions and floor shadows (preview.25)

Party Setup now uses a shared starfield and floor, perspective-sized poses and shadows projected from each character’s selected artwork. Nameplates show sheet level, sheet name and Element image, with the configured Path image and name below. Trial Characters display a bold red **TRIAL** label.

Use **01–06** to load shared party configurations. Name a preset and use **Save preset** to store it without changing active membership, or **Lock in changes** to save and apply it. Unsaved local drafts survive switching between presets while the window is open. Existing player protection, GM requirements and revision checks apply to every preset.

The right-hand **Optional Character** slot accepts one Trial Character or an item-unlocked character. The GM links **Unlocking item** under **HSR Settings → Character → Party membership** by dropping an Item. That character becomes selectable when the main party holds the Item or a source-matched copy. Same-name Items, zero quantities and inactive holders do not unlock it. Inventory changes update the open party menu; the GM checks eligibility again when saving or applying a formation. The optional character follows the main four on the combat HUD.

## Shared Party Setup and encounter fixes (preview.24)

Update Memosprites to **1.4.1** as well. Open **Party Setup** from the combat HUD, HSR toolbar, phone hub or main-character selector. Four position dropdowns and **Swap slots** arrange the shared party while protecting active player characters. **Lock in changes** saves the order used by every client's combat HUD. Concurrent edits preserve stale drafts and require reloading the current party before saving.

The GM configures four independent artworks per character under **Configure slot artwork**, with image selection, alignment, scale and flip for each position. Moving a character between positions selects the matching artwork automatically. Under **Party Requires**, drag up to four world character sheets into the requirement slots and save the list. Its on/off toggle retains the assigned characters; when enabled, every required character must be present before anyone can lock in a lineup or change their main character.

Boss phase changes now isolate each token's Actor, serialize transitions, preserve embedded item/effect references, recover failed transitions, and follow the active phase's initiative artwork. This release also fixes deleted-Combat and D&D5e movement access errors, avoids stale prepared bonuses, and reduces repeated stat and HUD work. Memosprites 1.4.1 supplies matching HUD refresh and damage attribution fixes.

## Summon resources and replacement (preview.23)

Update Memosprites to **1.4.0** as well. Every live summon supplies its own HP semicircle, including when an older saved design hid the arc. In each Skill or Ultimate summon row, choose **Show resource? → None / Dots (3) / Percentage / HP**, its initial value and maximum, and **Uses own initiative / Takes its turn with you**. Dots float without an enclosing shape. Direct Skill companions default to dots; spell summons, including spells cast by Skills, default to no extra resource. **Abilities → Skill → Spell summons** lists each summon profile from the character's spells with independent settings.

An occupied companion slot opens **“you still have a summon out, do you wish to dismiss and summon your new creature?”** with Yes/No. No or cancelled placement keeps the existing creature and its turn. Yes followed by completed placement removes the old scene token, its synthetic Actor, and its initiative entries before the replacement appears with its new portrait, HP and resource. Multiple creatures from the same cast are dismissed together. Source Actors in the Actors directory remain available for later summons. The default gives each new creature a rolled initiative; **Takes its turn with you** gives it no separate tracker turn.

## Native spell-style summon placement (preview.22)

Skill/Ultimate creature lists and Memosprites 1.3.3 now use D&D5e’s native token placement, the same preview used by summon spells. Move the token preview, left-click to place each copy, and right-click or Escape to cancel the whole pending cast. No custom PIXI square overlay is used. Invalid positions reopen the native preview with a warning. The GM still validates range, occupancy and lighting walls before creation; existing cancellation/refund, initiative and live HP/portrait behavior remains. Update both Ultimates and Memosprites.

## Summon size and lighting

Summon collision checks now resolve the caster’s Level document correctly, allowing valid placement in mapped rooms and on open maps. With no lighting-blocking walls or surfaces on that level, only the selected square must be in range and on the map; larger creatures may extend beyond the zone or map edge. Full-size occupancy checks still apply. Maps with lighting barriers retain full-footprint checks. Skills, Ultimates, native spell summons and Memosprites share these placement rules.

## Compact Actor controls and NPC allies

Toughness, Multitype, NPC Enemy/Ally, Planar Relics and Boss Encounter share a compact Actor sheet header area. The Toughness dialog also links directly to Multitype. Ally NPCs use blue initiative frames and hide/disable Toughness; Enemy NPCs use red and enable it. Current/max Toughness, weaknesses and ability settings are retained. Unlinked summons retain independent combat state. The NPC header’s crop icon (also in Toughness → Format Initiative Portrait) opens the visual initiative picture editor: drop/browse an image, drag, zoom and flip. Framing saves on the source NPC and applies to all of its existing and future token copies across scenes, whether Ally or Enemy. Duplicating a configured world NPC retains the same portrait source. Normal and enhanced portraits remain separate designs.

Planar Ornaments 1.0.16 adds its compact Relics and Original/Buffed stats icons to the same area and excludes spell/ability usage windows. Search **NPC ally** or **compact header** in Help Documentation for the illustrated guide.

## Multitype Elements for every Actor

Enable **Multitype?** on any PC, NPC or summoned creature. On PC sheets use **HSR Settings → Combat → Multitype & Element Change**; the GM can also use the **HSR Element Settings** shuffle button in any Actor sheet header.

- **Multitype attacks** (mode switch OFF): assign an HSR Element to an owned Item or individual activity. Resolution is activity → Item → Actor. Open **Assign attack Elements** or the Item sheet’s **HSR Attack Elements** button. Each dropdown saves immediately.
- **Type Changer** (mode switch ON): hot-swap the Actor’s Assigned Element from its sheet, **Star Rail GM Panel → Element Change**, or **DM Combat → Element Change**. Linked tokens share their world Actor; unlinked NPCs and summons use their own token Actor row.

Standard D&D5e and MidiQOL use the same captured attack Element for Toughness matching. MidiQOL respects confirmed hits; repeated notifications apply once per damage event/target. Existing rolls retain their captured Element after live changes. This does not rewrite D&D5e damage types or resistances. Disabling Multitype preserves attack assignments and the last Actor Element.

Open **Star Rail → Help Documentation** and search **multitype**, **type changer** or **attack element** for the illustrated guide and detailed field reference. New controls include hover and keyboard help.

## Illustrated help and hover documentation (preview.16)

Open **Star Rail rocket on the left rail → Help Documentation**, below the other tools. GMs and players can search the entire manual, browse grouped contents or use its A–Z index. The 54 guides include worked examples, screenshots, diagrams and individual field/control references. Click an illustration to expand it. Try `alt ult`, `pet range`, `HP cost`, `art` or `memosprite dots`; multiple keywords narrow results. Press `/` to focus search and Escape to clear it.

Hover or keyboard-focus controls throughout character HSR settings, GM Panel, DM Combat, Star Rail apps and installed Memosprite configuration for meanings, units, limits and disabled/current state. Dynamic rows receive the same help. Contextual **? Help** buttons open the relevant guide. Reading help never spends resources or changes configuration. The current in-game manual takes precedence over older README feature notes.

The documentation and illustrations are bundled in `docs/` inside the release ZIP and require no external documentation service. Companion hover help is supplied by Ultimates when the separate Memosprites addon is installed.

## Skill and Ultimate summons (preview.15)

In a character’s **HSR Settings → Abilities → Skill**, or **Ultimates → Ultimate Summoning**, enable **Summons creature?**. Drag existing world Actors from the Actors directory into the list, or choose **Add existing Actor**. Drag rows to reorder them; **Count** sets how many copies of the selected creature to place. Skill and Ultimate lists and radii are independent. These settings also apply to the character’s enhanced abilities, with no Path requirement.

Set **Summoning radius** in the scene’s distance units (for example, 30 ft on a 5-ft grid). Using the ability opens the creature menu, then opens the same native token preview used by D&D5e summon spells. Move the full-sized preview, left-click to place each copy, or use **Esc** or right-click to cancel the entire pending cast. Tokens inherit the source Actor’s prototype-token size and settings and appear with a brief summoning animation. Existing Actors are referenced; their base documents are not modified.

With lighting boundaries present, the entire footprint must be inside the radius and scene. Without those boundaries, only the selected square must fit inside the radius and scene. The full creature must always be clear of other tokens. A lighting-blocking wall prevents summoning across it or straddling it, even if that wall allows movement. Open doors and walls on other levels are respected. The active GM validates ownership, the saved creature choice, quantity, size, range, occupancy and barriers before creating tokens; a connected GM is required for player casts.

Invalid placements show **Cannot Fit**. If nothing fits or placement is cancelled, no SP, HP or Ultimate charge is spent. Queued Ultimates create their creatures when their Ultimate turn begins; if the chosen space is no longer available, the player can reposition. A blocked or cancelled queued summon restores the original Energy or alternate counters and continues initiative. Partial token-creation failures are cleaned up, and ending combat restores reserved summoning charges.

In **Abilities → Skill**, **Skill point cost:** offers **0–5** or **Custom**, retaining existing numeric costs. A successful cast automatically deducts that amount from the shared SP bar. **Has HP requirement?** adds **Half HP**, **10% HP**, a **Custom constant**, or a **Custom roll (xDy)** such as `2d6`. Percentages can use **Current HP** (default) or **Maximum HP**; costs round down. Dice are rolled once by the GM, and the character must have enough actual HP to pay; temporary HP is not consumed. A cost may reduce HP to zero. Blocked summons do not trigger Skill/Ultimate cast rewards.


## Character sheet ability scores

The **REGEN** (Energy Regen) and **BREAK** (Break Effect) cards use the native D&D5e ability-card shape, colors, modifier and score-box styling. Hover either card for its full name. All eight scores share a responsive row: cards, labels and score fields scale together as the sheet width or sidebar changes, keeping the row inside the sheet. Owners and GMs can edit the added scores directly; the saved values and modifier calculations are unchanged.

## Alternate Ultimate orb builder

Check **Character sheet → HSR Settings → Alternate Ultimate → Alternate Ultimate?** to replace that character's Energy orb with a custom orb. The builder button appears while checked. Uncheck to restore the normal orb; the saved design and counters are retained.

The mode checkbox saves immediately. Alternate mode replaces the standard image and Energy fill in the floating orb, combat HUD, and sheet previews, including while an enhanced stance is active. Unchecking restores that stance's normal Ultimate artwork. Other sheet autosaves preserve the mode switch.

- Open **Ultimate Orb Builder**. Add components, browse existing images, upload multiple images, or drop images/Items onto the canvas. Transparent artwork keeps its shape.
- Select each component, drag to position it, and use the corner/rotation handles, wheel, or numeric fields to scale and rotate it. Layers can be reordered or duplicated.
- Choose an active image and optional off image. Without an off image, the active image appears greyed out. The builder detects the image's main color for its glow; the color, per-component glow, and overall glow can be changed.
- Preview all on, all off, or live counters, then **Save orb design**. Preview switches do not change live progress.
- Choose **Activation mode → Free activation** for individual GM checkboxes. Choose **Circular counter** for a single cumulative charge counter: select the **Starting icon**, assign each component a unique **Sequence order**, and set the **First activation number** (default 1). The sequence wraps after the last order; increasing the counter lights the next icon while keeping earlier ones lit. A first activation number of 3 means values 0–2 light nothing, 3 lights the starting icon, 4 lights the next, and so on.
- In **GM Panel → Character Resources**, or **DM Combat Menu → Alt Ultimates**, use the component checkboxes in free mode or the number/−/+ counter controls in circular mode. Decreasing the circular counter turns later icons off for corrections. Every component must be on before the Ultimate is available. Using it resets all counters. Normal Energy gains (including direct Energy flag awards) are blocked while alternate mode is enabled.

The custom artwork appears in both the floating orb and party HUD. Hotbar activation uses the same counters. Existing ownership checks, enhanced stances, splash art, descriptions, and interrupt/queued turns still apply. Normal Energy is retained separately while alternate mode is used. Casting either alternate mode resets both its independent switches and its circular counter to zero. Existing preview.6 designs default to Free activation.

The combat HUD's ready glow sits above the portrait and behind the Ultimate orb. Its edge is inset beneath the artwork, with a soft halo that pulses in brightness without growing away from the orb. Consuming an Energy, free alternate, or circular alternate Ultimate removes the ready glow.


## Enhanced alternate Ultimates

In **HSR Settings → Enhanced Form → Enhanced Ultimate**, enable **Enhance Ultimate?**, then use the **Enhanced Ultimate type** switch: **OFF = Standard**, **ON = Alternate**. Standard shows an Energy orb preview, the shared Current/Maximum Energy and Energy Regen settings, and enhanced orb artwork. Alternate shows its custom orb preview and design controls. Enhanced splash artwork, description and optional automation apply to either type. Description and automation fields are optional; enabling the enhanced Ultimate and meeting its charge requirements is sufficient to activate it.

With Alternate selected, **Use regular alternate configuration** immediately copies the regular alternate orb's saved images, layout, off artwork, colors, glow, activation mode, sequence and start settings into the enhanced orb. **Design different layout** opens the independent enhanced designer to add or change its own elements. These copies remain editable independently. Copying and switching types preserve both forms' saved designs and live progress. Standard Energy controls edit the character's existing shared Energy pool and remain subject to its current Energy gain rules.

Regular and enhanced forms can each use Energy or their own alternate orb. Their designs, free switches and circular counters are independent. The active form determines the combat HUD, floating orb, hotbar readiness, GM combat controls, Energy-gain blocking and which counters are consumed. Switching forms restores that form's saved progress.

The regular designer has **Copy design to Enhanced**; the enhanced designer has **Use regular orb design**. These copy the layout, images, off images, colors, glow, mode, sequence, starting icon and first activation number into an editable enhanced draft. Press **Save orb design** to apply it and enable the enhanced alternate Ultimate. Copying a design preserves both forms' existing live counters, and later edits do not change the other design.

Existing characters whose enhanced alternate mode has never been configured retain the previous shared regular-orb behavior. Changing the enhanced alternate checkbox or saving an enhanced design makes that form independent. Unchecking it uses Energy while enhanced; the normal form keeps its own saved mode.

## Character settings menus and search

GM character settings are grouped into **Character**, **Ultimates**, **Abilities**, **Enhanced Form**, **Artwork**, and **Combat**. Related controls stay together; token transitions start collapsed, and sections retain their saved collapse state. Changes still autosave, with the explicit Save Configuration action available.

Every menu has the shared search bar. Search **All menus**, or choose **This menu**; selecting a menu while searching narrows results to that menu. Nonmatching settings disappear without changing their values. Clear or Escape restores the menu. Search temporarily reveals matching controls inside collapsed or conditional groups; clear the search to see related enabling switches.

Keywords combine to narrow results: `alt` or `alt ult` finds alternate Ultimates, `art` finds artwork and image controls, `picture crop` finds portrait positioning, and `token skin` finds token artwork. Related terms, field names, partial words and small spelling mistakes (such as `portriat`) are supported. Search is local and does not send character information to an external service.

## Ultimate automation

**HSR Character Settings → Ultimate & Splash Artwork → Ultimate code** runs the character's saved `ultimateScript` once when a charged Ultimate begins. It works from floating orbs, combat HUD buttons, and hotbar macros, with either Energy or alternate counters. It supports asynchronous JavaScript with `actor`, `token`, `combat`, `combatantId`, `config`, `game`, `canvas`, `ui`, `foundry`, `Hooks`, `punchline`, `talent`, `skillPoints`, and `tsru` helpers. The separate Ultimate Text remains descriptive and is posted to chat.

Enhanced Ultimate can use its own optional code. Leaving that field blank uses the ordinary Ultimate code. Queued Ultimates execute when their temporary turn begins, after the current allied turn finishes; the Ultimate Complete button still completes that turn. Player activation results use the accepted action, including alternate Ultimates which retain their Energy.

If a cast is blocked, the notification identifies a disabled Ultimate system, missing component artwork, or the current Energy/counter progress. Partial charge never runs the code or consumes resources.

Preview.9 repairs the full queued sequence on Foundry v14: the turn order is rebuilt before selecting the temporary Ultimate combatant and again before resuming the interrupted turn. A waiting cast also watches for the allied turn to end, so a missed or suppressed combat hook cannot leave it stuck. Temporary Elation, Talent, Aha, and Action Advance turns do not count as the normal allied turn that must finish first.

Splash artwork renders above application windows. Existing descriptions saved in the older script field are recovered as text without rewriting the actor on read; genuine saved JavaScript still runs. Scripts returning a description or their own ChatMessage are supported, and a failed automation still posts the configured description and cleans up its temporary turn. Explicitly disabled Ultimate systems remain disabled.

## Eidolon Resonance

Character sheets include a shared GM/player Eidolon tab with six sequential unlocks. GMs can configure the background, five-shard glass layer, isolated E3 layer, title font, per-Eidolon artwork, titles, crop position, zoom, activation state, and a per-character Item used as activation currency.

## Shared Skill Points

- One synchronized, party-wide Skill Point pool with configurable maximum and combat-start values.
- Uploadable illuminated and empty point artwork, configurable points per row, and right-to-left row drain order.
- A movable and resizable meter plus per-character movable Skill buttons.
- GM-authored per-character Skill descriptions. Using a Skill deducts one point and posts its formatted text to chat.

## Elation and Punchline

- A world-level “Elation on Team?” switch controls Punchline and every Aha Instant feature.
- Choose a saved Path as the Elation Path. Matching characters generate their configured Punchline amount on damage; other player characters generate +1.
- The shared movable Punchline counter supports custom mask artwork and a custom number font.
- Punchline number font size is independently adjustable from Aha Config.
- When Aha's turn begins, matching Elation Path characters receive temporary portrait-backed Elation Action turns immediately after Aha, ordered by their existing initiative from highest to lowest.
- Each temporary turn posts that character's Elation Action text to chat and waits for its owner to press **Complete Elation Action**. After the final action, Punchline resets to zero, the temporary turns disappear, and combat resumes.
- Skill, Ultimate, and Elation Action descriptions are descriptive text. Ultimate automation has a separate optional GM JavaScript field. Their normal resource, animation, and turn behavior still resolves when the description is empty.

## Talents and Talent Points

- Talent Text is the character’s displayed description. Combat Talent Points have separate current, trigger-maximum and overcap values.
- Held points reset for a new combat; the configured limits are preserved. Eligible actors need the active combat/battlefield context.
- Reaching a positive trigger threshold queues the supported Talent turn flow. GMs can assign points through the live resource controls.
- The current general event dispatcher forwards supported events to Light Cones. A legacy Talent script field is not a promise of arbitrary event-driven kit automation; implement custom mechanics through an explicit supported workflow or deliberate code.

A Foundry Virtual Tabletop v14 module for D&D 5e that recreates Honkai: Star Rail-style Ultimate energy and interrupt turns.

## Features

- A reusable **Star Rail Materials** Item compendium containing Nameless Honor materials plus 95 HSR synthesis outputs, every required reagent, and a green unlock card for every bundled recipe.
- Original HSR artwork for crafted items and reagents, with the original HSR effect retained in a GM-only description and a restrained D&D 5e adaptation shown to players.
- Automatic, non-destructive installation of bundled HSR recipes into Party Crafting. Existing GM-customized recipes are preserved, and every card unlocks its corresponding recipe through the normal party-wide redemption rules.
- The GM recipe menu lists and searches recipes; each opens in its own editor, and New Recipe opens a separate editor.
- The GM Mission Manager shows mission cards by type. New missions begin hidden until activated, and missions completed after reward distribution move into the player's Archived Missions tab.
- Character sheet settings group Energy, Ultimate, splash artwork, and orb controls together with quick section navigation. Phone wallpapers appear inside the app screen behind the buttons.
- A movable and resizable circular Ultimate orb for every configured player character.
- Bottom-to-top animated Energy fill.
- Element-defined charging and fully charged colors inherited by every assigned character.
- Green **Ultimate Ready** text at 100% Energy.
- Per-user saved orb position, size, and visibility.
- Automatic Energy gain when a character attacks or is attacked.
- Configurable Energy score, maximum, and base gains.
- Energy modifier: `floor((Energy Regen score - 10) / 2)`.
- A GM-only Ultimate tab injected into D&D 5e character sheets.
- Formatted Skill, Ultimate, and Elation Action chat cards.
- A one-second, world-wide cinematic artwork splash (duration is configurable).
- Temporary interrupt turns inserted into the Combat Tracker.
- GM-defined custom Elements with uploaded icons and colors.
- GM-defined Paths with browseable or drag-and-drop icons; assigned Element and Path badges appear beside the character portrait.
- Immediate GM-only manual Energy override on each character's Ultimate tab.
- Per-character GM-only Skill, Ultimate, and Elation Action description editors.
- A left-side GM panel for live Energy, Punchline, Skill Point, Talent Point, and gain-value adjustments.
- GM Action Advance turns that interrupt combat for a selected initiative participant, then resume the interrupted turn.
- Per-token temporary Toughness weakness checklists in the GM panel. Permanent sheet selections remain checked and locked, targeted enemies are highlighted, and temporary weaknesses remain visible until reset.
- Per-enemy temporary Toughness weaknesses from the GM panel, layered over permanent sheet selections.
- Per-enemy and Scene-wide controls that remove temporary weaknesses and return to permanent selections without changing the NPC sheet configuration.
- GM-only enemy Toughness bars with configurable maximum/current values and Element weaknesses.
- Matching player Elements automatically deal Toughness damage equal to the attack's raw dice results, excluding flat modifiers.
- Players can see enemy Toughness bars, but weakness dots remain hidden until that Element successfully deals Toughness damage.
- Player-owned character attacks launched from hotbar macros can transmit their raw damage dice and selected targets to the GM-authoritative Toughness system.
- Midi-QOL support, with a core D&D 5e chat-message fallback.
- GM-authoritative socket handling for player Ultimate requests.

## Installation

Paste this manifest URL into Foundry's **Install Module** dialog:

`https://github.com/Telynor/telys-star-rail-ultimates-v2/releases/latest/download/module.json`

The GitHub repository is `telys-star-rail-ultimates-v2` under the `Telynor` account.

## GitHub release setup

1. Open the public GitHub repository named `telys-star-rail-ultimates-v2`.
2. Upload the contents of this project to its `main` branch. `module.json` must be at the repository root.
3. Push changes to `main` (or run the release workflow manually).
4. The included GitHub Action reads the manifest version and automatically creates the matching release and installation ZIP.
5. The ZIP contains `module.json` at its root, as Foundry requires.

## Using the module

1. Enable the module in a D&D 5e world.
2. As GM, open **Game Settings → Configure Settings → Module Settings → Manage Elements** and create the campaign's Elements.
3. Open a player character sheet and select the GM-only **Ultimate** tab.
4. Enable the character, set Energy values and gains, write its ability descriptions, upload HUD and splash artwork, and assign an Element and Path.
5. Save. Owners of that actor receive an orb automatically. Use the HUD toggle in the Token Controls toolbar if an orb is closed.
6. At full Energy, click the orb to trigger the splash, interrupt turn, and formatted Ultimate chat card.

## Energy rules

For both attack and attacked gains:

`final gain = max(0, configured base gain + Energy Regen modifier)`

The modifier is calculated like a D&D ability modifier:

`floor((Energy Regen score - 10) / 2)`

"Attacked" can be configured per actor to mean either targeted or hit. Midi-QOL provides exact hit detection. Without Midi-QOL, the module uses targets recorded on the D&D 5e chat message; if hit data is unavailable, the configured targeted/hit fallback is used.

## Notes

- A connected GM must be present for player activation requests and authoritative Energy automation.
- Character and unlinked-token actors are supported, but actor ownership controls who sees each orb.
- The module stores its data in Foundry flags and does not modify the D&D 5e system schema.
- Prevent duplicate attack awards by letting Midi-QOL take priority whenever it is active.

## Updating

When publishing a new version, change `version` and the release filename in `module.json`, then create a matching GitHub release tag.

## Menu shortcuts and phone wallpapers

Open **Game Settings → Configure Settings → Tely's Star Rail Ultimates → Menu Keyboard Shortcuts** to record a shortcut for each menu. Each user's shortcuts are personal; only GMs see and can bind GM menus. Existing Foundry and module shortcuts are checked before saving a new combination. The same actions are also available in Foundry's Configure Controls panel.

In the **Phone Hub Designer**, use **Each Character's Wallpaper** to browse and save an image for each PC. Each card saves only that character's wallpaper. Select **Edit Phone** to set its crop, position, zoom, and button layout.

In a character's GM-only **Character Settings → Enhanced Stance**, enable the controls and choose replacement Combat HUD, Skill, Talent, and initiative portraits. Check **Enhance Ultimate** for alternate splash and orb art, an alternate description, and an extra effect posted to chat. The GM panel then shows an ON/OFF button for that character; OFF immediately uses the original artwork and Ultimate text again.

## Star Rail Materials compendium maintenance

The editable Item sources live in `packs/_source/star-rail-materials`; the normalized recipe source is `data/hsr-recipe-catalog.json`. After changing either the catalog or the conversion rules in `tools/build-star-rail-materials.mjs`, run `npm install` once and then `npm run build:materials` to rebuild the Foundry LevelDB pack and `data/star-rail-recipes.json`. HSR item and recipe IDs are stored in module flags so future additions can be deduplicated reliably. Increment `HSR_RECIPE_CATALOG_VERSION` when shipping catalog changes so existing worlds receive only newly bundled recipes without overwriting GM edits.
- Cinematic Ultimate title cards with configurable title/subtitle placement, custom TTF/OTF/WOFF fonts, geometric accents, and live preview
- Title-card squares and underline automatically inherit the assigned Element's charging color
- Editable Energy Regen ability card beside the six standard character abilities; all automatic Energy gains use its D&amp;D-style modifier
- GM-only Aha Instant floating button with configurable artwork, color, and synchronized WebM playback beneath the Foundry interface

## Skill spell casting and live summon HUD (preview.19)

In HSR Settings → Abilities → Skill, enable **Casts spell?**, then flip **Spell source** between **Spell known** (an existing owned spell) and **Other** (drop a spell from a compendium). Other imports/reuses an owned copy for correct caster and effect attribution. The Skill pays its SP/HP price before normal spell use; cancellation, failed summoning or Cannot Fit refunds those payments. Native slot and Item resource consumption are replaced by the configured Skill price for this cast.

Update Memosprites to **1.3.2** as well. Full token footprints must clear lighting barriers at selection and creation. Character, ability and native spell summons temporarily use their exact token HP and colored artwork on the summoner’s companion HUD. At zero HP or token/scene removal, the HP arc hides and saved portrait/default settings return. Companion summoning supports all Paths. Search the illustrated field manual for **Spell known**, **Other**, **compendium**, **Cannot Fit** or **live summon HP** for detailed setup and tooltips.

Preview.20 also preserves the shared SP balance when one character cancels a spell while another character’s Skill payment is still being saved.

## Busy-scene performance

Token movement skips global Toughness/HUD redraws. Toughness graphics are reused until their values, geometry, visibility or weakness colors change; combat membership is indexed once per refresh. Actor changes update bars for that actor’s tokens. HP-only changes refresh party/companion HP and boss HP without rebuilding unrelated orbs or the initiative carousel. Outfit reconciliation responds to appearance and unlock changes rather than ordinary HP/Energy updates. The combat menu computes only its visible tab, and unchanged HUD markup retains its DOM nodes.

**Configure Settings → Tely’s Star Rail Ultimates → Combat HUD refresh interval (ms)** controls a per-client visual queue. Default: **50 ms**; try **100 ms** on slower clients. Range: 16–250 ms. Bursts of actor/combatant updates share visual refreshes. Damage, resource accounting, document writes and turn rules remain immediate. Scene teardown cancels queued drawing work.

Run `node --test tests/visual-performance.test.mjs` for the deterministic preview.38 comparison. With 250 tokens and 250 movement events, the released path builds 62,500 bar containers and performs 7,843,750 combatant comparisons; the optimized movement path performs neither. A burst of 250 NPC HP changes shares one party/companion HUD pass. Changed Toughness or dimensions still rebuild the affected bar. These mocked-canvas work counts are not measured Foundry FPS.

For live diagnostics, `game.modules.get("telys-star-rail-ultimates").api.performance.snapshot()` reports requests, flushes, executed/pending jobs, last/peak synchronous flush duration in milliseconds, and Toughness builds/reuses. `.performance.reset()` resets these counters. This covers this module’s queued drawing work, not total frame time, lighting, network latency, or other modules.


### Duplicate weapon damage correction (preview.40)

The Light Cone preparation integration no longer calls `Item.prepareFinalAttributes()` a second time. D&D5e inserts weapon base damage into its prepared activity during that method, so a repeated call could turn a normal `1d6 + 4` attack into two complete `1d6 + 4` damage components during combat. Light Cone actor bonuses now apply before the system’s existing item-finalization pass; actors without finalizing items still receive their bonuses. Legitimate additional damage parts remain intact. This corrects preparation in memory without editing saved weapon or activity definitions. After installing the correction, reload the world client to rebuild prepared data.
