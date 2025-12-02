
You'll need areas.json, events.json, and qualities.json from a StoryNexus game export (the [Black Crown Project][BCP] is the only public one I know of) or those same three files from Sunless Sea (on Windows, once you run the game, copies of these are stored under `AppData/LocalLow/Failbetter Games/Sunless Sea/entities/`).

In order to avoid the need for a web server, I've renamed them from `.json` to `.js` and prefixed them with `var rawAreas =`, `var rawEvents =`, and `var rawQualities =` respectively (the classic JSONP technique). Put them in a subfolder called `sea/`, or edit the `<script>` tags in `index.html`.

[BCP]: https://github.com/bonfiredog/blackcrownproject/blob/master/assets/main_if/tbcp_storynexus_dump.zip
[JSONP]: https://en.wikipedia.org/wiki/JSONP

Note that you can also use a Unity asset decoder to pull the JSON files directly out of the Sunless Sea game files, but I don't remember which asset file they're in, and they're like resource 67 within that file or something so they're well into the middle. Easier to just run the game and grab the decoded files from your home directory.

It's also *possible* to pull the data from Sunless Skies, but those are encoded into a binary format: I think I used https://github.com/andraemon/SunlessByteDecoder to figure out how to extract them. That JSON format is a little different but I did modify my code to (mostly, I think?) handle either.


Sunless Seas Qualities to try looking at:

* Iron, Mirrors, Veils, Pages, Hearts (captain stats)
* Hull (ship stat: others aren't used in conditions, huh?)
* Fuel, Supplies, Hunger, Terror (consumables)
* Acquaintance: Sojourning with the Sisters (early-game-ish story)
* Something Awaits You (set randomly 1-100 every minute while sailing, triggers all sorts of stuff: the Wretched Mog one makes me laugh)
* Echo (currency of London/the Bazaar)
* Fragment, Secret (experience/upgrade points)
* Empire of Hands: Delightful Archaeology
* Learning About: ...

See also:

https://sunlesssea.fandom.com/wiki/Map#Map_Generation
