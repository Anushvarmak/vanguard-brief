---
title: "How Stealth Actually Works: Radar Cross Section Explained"
description: Why stealth aircraft are not invisible—and how shaping, edge alignment, S-ducts, and radar-absorbent materials shrink a 20-ton fighter's radar signature to the size of a marble.
date: 2026-12-07
theme: aviation
image: /images/how-stealth-works-rcs.svg
tags: Aviation, Aerospace, Defence, Military
---
"Stealth" is one of the most misunderstood words in aviation. Popular culture often imagines a stealth fighter as completely invisible, like a cloaking device in science fiction. In reality, **stealth aircraft are not invisible**—they simply shrink their **Radar Cross Section (RCS)** so drastically that enemy radars detect them too late to react.

In this explainer, we break down what Radar Cross Section actually measures, why 90% of stealth comes from geometry rather than paint, and how modern radars try to counter it.

## In 30 seconds

- **Stealth means "Low Observability", not invisibility:** A stealth jet shrinks the distance at which an enemy radar can lock onto it—for example, from 200 km down to 30 km.
- **What is RCS?** Radar Cross Section (measured in square metres, **m²**) is how big an object *appears* to a radar, not its physical size. A conventional 4th-gen fighter has an RCS of ~5–15 m²; an F-22 or F-35 has an estimated frontal RCS of ~0.0001 to 0.0015 m² (marble to golf-ball size).
- **Geometry beats paint:** Roughly **90% of stealth comes from airframe shaping**—aligned wing edges, canted tails, S-duct intakes, and internal weapon bays. Radar-absorbent paint (RAM) handles the remaining ~10%.
- **The Physics Trap:** Stealth is optimized against high-frequency **X-band fire-control radars**. Low-frequency **VHF/UHF search radars** can often detect that *something* is in the sky, even if they cannot guide a missile onto it.

![How Stealth Actually Works: Radar Cross Section](/images/how-stealth-works-rcs.svg)

*The three pillars of stealth engineering: airframe shaping, internal bays & S-ducts, and radar-absorbent coatings.*

---

## What Is Radar Cross Section (RCS)?

A radar works like a flashlight in a dark room: it sends out radio waves and listens for echoes bouncing back.
- A flat metal wall facing the radar bounces almost 100% of the energy straight back.
- A 90-degree corner (like where a wing meets a vertical tail) acts as a **corner reflector**, bouncing radar waves directly back to the transmitter regardless of angle.

RCS measures how much radar energy is reflected back to the receiver:
- **B-52 Bomber:** ~100 m²
- **Conventional 4th-Gen Fighter (Su-30MKI / F-15):** ~5 to 15 m²
- **4.5-Gen Reduced-RCS Fighter (Rafale / Typhoon):** ~0.5 to 1 m²
- **5th-Gen Stealth Fighter (F-35 / F-22):** ~0.0001 to 0.0015 m²

Because radar detection range scales with the **fourth root** of RCS, shrinking RCS by 10,000× cuts a radar's detection range by **90%**—giving the stealth pilot the decisive "first look, first shot" advantage.

---

## The 4 Engineering Tricks Behind Stealth

### 1. Edge Alignment & Shaping

![F-117 Nighthawk showing early flat-faceted stealth geometry](/images/stealth-f117-facets.jpg)

*F-117 Nighthawk: Early 1970s computing power could only model flat triangular facets to bounce radar waves away from the receiver.*

![B-2 Spirit flying wing escorted by F-22 Raptors](/images/stealth-b2-f22.jpg)

*B-2 Spirit & F-22 Raptors: Modern supercomputers enabled smooth, curved flying-wing and blended-body stealth shapes.*

Look closely at an F-22, F-35, or India's AMCA from above:
- The leading edge of the main wing is **parallel** to the trailing edge of the opposite horizontal stabilizer.
- Access panels, weapon bay doors, and landing gear doors have **sawtooth edges** angled in the exact same directions.
- Instead of scattering radar waves everywhere, the aircraft gathers incoming radar energy and reflects it into a few razor-thin spikes in harmless directions—never back toward the enemy radar.

### 2. Serpentine S-Ducts & DSI Intakes
A jet engine's spinning titanium fan blades are an enormous radar reflector. Stealth aircraft route incoming air through a curved **S-duct** coated in radar-absorbent material so enemy radar beams cannot physically "see" the engine face.

### 3. Internal Weapon Bays & Smooth Skin
External missiles, pylons, and drop tanks destroy stealth instantly. Every 5th-gen fighter carries its missiles inside **internal belly bays**, and embeds its antennas and sensors flush inside the composite skin. Even the cockpit canopy is coated with a microscopic layer of gold or indium-tin-oxide so radar waves bounce off the glass instead of entering the cockpit.

### 4. Radar-Absorbent Material (RAM)

![Northrop Grumman B-21 Raider next-generation stealth bomber](/images/stealth-b21-raider.jpg)

*Northrop Grumman B-21 Raider: Next-generation stealth bomber combining ultra-smooth composite shaping with advanced low-maintenance RAM coatings.*

RAM coatings are infused with microscopic iron-ferrite or carbon particles that trap remaining radio waves and convert their energy into negligible amounts of heat.

---

## Can Stealth Be Defeated?

Stealth is not magic—it is a constant cat-and-mouse game:
1. **Low-Frequency Radars (VHF/UHF):** Long-wavelength radars can spot stealth aircraft at long ranges, though their resolution is too blurry to guide a missile directly.
2. **IRST (Infrared Search and Track):** Stealth jets still generate heat from their engines and air friction. Modern fighters (like the Su-35, Rafale, and Eurofighter) use passive infrared cameras to spot stealth jets without turning on their radar.
3. **Multi-Static Radars:** Having a transmitter in one location and receivers in several other locations catches the radar spikes that a stealth jet deflects away from the main transmitter.

---

## Test Yourself

Click on any question to view the verified answer.

Q: Does stealth paint make an aircraft invisible to radar?
A: No. Roughly 90% of radar stealth comes from airframe geometry (edge alignment, canted tails, S-ducts, and internal weapon bays) that deflects radar waves away. Radar-absorbent material (RAM) coatings only absorb a small fraction of remaining energy.

Q: Why do stealth fighters have sawtooth edges on their doors and panels?
A: Sawtooth edges are aligned parallel to the aircraft's main wing and tail angles so that radar reflections are concentrated into narrow, harmless directions rather than scattering back to the enemy radar.

Q: How can non-stealth fighters still try to detect stealth aircraft?
A: By using passive Infrared Search and Track (IRST) sensors to detect the heat of the aircraft's skin and exhaust, or by networking with ground-based low-frequency (VHF/UHF) early-warning radars.

---

*I am a civilian writer and researcher. This explainer relies exclusively on open-source aerospace engineering principles and publicly released technical literature.*

## Sources & Official References

- **Lockheed Martin & Northrop Grumman:** Public Stealth & Low-Observability Engineering Overviews
- **AIAA / Journal of Aircraft:** Principles of Radar Cross Section Reduction
- **ADA / DRDO:** AMCA Airframe Shaping and S-Duct Intake Releases
