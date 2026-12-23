# Checkers
Checkers in VR and on mobile: burgers tegen militairen. Speel op https://umop3p1sdn.github.io/Checkers-/

- `index.html` beeld, bediening, regie en spelverloop
- `lib/regels.js` damregels (internationaal, 10x10), zonder beeld en los te testen
- `lib/figuren.js` figuren, wapens, vallen, voertuigen
- `lib/computer.js` computertegenstander (3 niveaus), draait als worker
- `lib/hawk.js` Black Hawk met open deur en losse rotors
- `lib/film.js` slotfilm en heli-ontvoering (eigen houdingen, camera en toneel)
- `lib/net.js` online spelen via Firebase; leest en schrijft alleen onder `/checkers/`
- `lib/three.js` three.js r170 (MIT)
- `CHANGELOG.md` wat er per versie nieuw is; `versie.sh` hoogt het nummer overal tegelijk op
- `art/` lichte kopieën van modellen, geluid en texturen uit Step-forward

## Bronnen
- Burgers: Microsoft Rocketbox Avatar Library, MIT-licentie (zie `art/LICENSE_burgers.txt`)
- Militairen, voertuigen en luchten: modellen en beelden van Sjoerd uit Step-forward
- Bewegingen en wapens: CC0
- Wapengeluid: The Free Firearm Sound Library, CC0. Motor: Meta Open Sound, CC0. Klappen: Kenney Impact Sounds, CC0
- Pijngeluiden: Michel Baradari, opengameart.org, CC-BY 3.0, bewerkt
- Texturen: polyhaven.com en ambientCG.com, CC0, en eigen beelden van Sjoerd
