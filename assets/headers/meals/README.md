# Page header clips

Since 2026-12-21.7 every page header shuffles its own B&W clips; Home shuffles ALL of them (CLIPS in shared.js).

- meals/co1-6 = cooking (Meals)
- gym/gm1-5 = training (Gym, training days)
- rest/re1-5 = rest (Gym, rest days)
- supps/sup1 = Supplements

Each clip: silent, ~5 s, H.264 CRF 20 (~0.4-0.9 MB) + a .jpg first frame shown until it plays. Add one: file in its folder + a line in CLIPS (shared.js) + a line in ASSETS (sw.js).
