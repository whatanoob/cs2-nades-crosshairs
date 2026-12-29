# Claude's version

The [binds](../Nade%20Crosshair%20Binds/README.md) and [crosshairs](../Crosshairs%20from%20the%20Video/README.md) from the video, redone by Claude. All five bind variants work from one settings file. And since a square crosshair is just a gap and a thickness, there isn't a file for each one, just a short list of lineups per map.

## Setup

1. Copy the [nade_lineups](nade_lineups) folder straight into your CS2 `cfg` folder (`game\csgo\cfg`).
2. Copy the map files for your resolution into `nade_lineups`: [1440p](1440p), [2880p](2880p) or one of the [extra resolutions](Extra%20Resolutions%20%28Untested%29). Only the height matters, so `1440p` works for 1920x1440, 2560x1440, etc.
3. Save your regular crosshair as `Default.cfg` in `nade_lineups`. The one in there is just a placeholder. [This web app](https://whatanoob.github.io/cs2-crosshair-cfg-generator/) can make the file from your crosshair code.
4. Open `binds.cfg` in `nade_lineups` and set your main key and your normal scroll wheel binds.
5. Add `exec nade_lineups\binds` to your autoexec. If you already use the original binds, replace the line that loads them.
6. In game, type `mirage_t`, `dust2_t` or `cache_t` in the console to load that map's lineups (there's no Cache for 2880p).

The extra resolutions were converted from `1440p` and haven't been tested in-game, so double-check those lineups. If yours isn't there, you can do the same: multiply every gap and thickness in the `1440p` files by your screen height / 1440. The thickness can't go over 32.

## What you can bind

The default is `bind Q +nade`, which works like in the video. For a different style, just bind something else:

| Command | What it does | Original |
| - | - | - |
| `+nade` | Tap to turn the lineup crosshair on/off. Hold and scroll to change lineup. | toggle_3 |
| `nade_toggle` | Turns it on/off. | toggle_2 |
| `+nade_hold` | On while you hold the key. You can scroll too. | hold_2 |
| `nade_1` to `nade_9` | Picks a lineup. | toggle_2, toggle_3, hold_2 |
| `nade_toggle_1` to `nade_toggle_9` | A key for each lineup, which turns it on/off. | toggle_1 |
| `+nade_hold_1` to `+nade_hold_9` | A key for each lineup, which shows it while you hold it. | hold_1 |
| `nade_next`, `nade_prev` | Next or previous lineup, without the scroll wheel. | toggle_3 |
| `nade_hide`, `nade_show` | Turns it off or on. Good for weapon keys: `bind 1 "slot1; nade_hide"` | New |
| `nade_say` | Tells your team which lineup you're going for. | New |
| `nade_go` | Takes you to the lineup's spot and aims for you. Practice only, needs `sv_cheats 1`. | New |
| `nade_edit` | Starts or stops making a crosshair (see below). | creation_binds |

Each lineup number also has its own colour, so you can tell them apart while scrolling. You can change or turn that off in `binds.cfg`.

## Adding your own lineups

1. In a practice game, type `nade_edit`. Scroll to resize the square, use ← → to fine-tune it, and ↑ ↓ for the thickness.
2. Type `nade_edit` again. The console prints the gap, the thickness and your position.
3. Copy the last lineup in the map's file (like `mirage_t.cfg`), change its number everywhere, and fill in the new values:

   ```
   alias nade_text_7      "echoln 7 – Where from -> Where to; echoln Lineup: What to aim at | How to throw it"
   alias nade_crosshair_7 "cl_crosshair_gap 160; cl_crosshair_thickness 22"
   alias nade_go_7        "setpos 100 200 300; setang -60 90 0"
   alias nade_say_7       "say_team Lining up: Where to from where"
   nade_add_7
   ```

4. Type the map's name again to reload it.

For a new map, copy one of the map files and add its name to the list in `binds.cfg`. Each map has room for 9 lineups.

If a lineup crosshair is already on, `nade_edit` adjusts that one instead, which helps if it's slightly off at your resolution. Just put the new numbers in its `nade_crosshair` line. `nade_edit` uses the arrow keys and leaves them unbound afterwards.

## The game's own nade crosshair

If your lineup crosshair disappears when you pull the pin, turn on *Keep Regular Crosshair* in the crosshair settings. To hide the game's crosshair instead, add `; nade_ingame_off` to the end of `nade_draw` and `; nade_ingame_on` to the end of `crosshair_default` in `binds.cfg`.
