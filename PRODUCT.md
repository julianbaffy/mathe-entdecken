# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Statisches HTML/CSS/JavaScript ohne Build-Schritt und ohne externe Bibliotheken (von Claude gewählt): lässt sich überall hosten. Die Übersicht liest `apps.json`; ein Node-Skript ohne Abhängigkeiten erzeugt sie beim Veröffentlichen aus den `app.json` der Applets.

## Users
Lernende am iPad (selbstständiges Entdecken) und die Lehrkraft am Beamer (Demonstration), beide mit demselben Applet. Kolleginnen und Kollegen (KuK) finden Applets über die Übersichtsseite und können eigene beisteuern.

## Product Purpose
Eine Reihe von Applets, die Inhalte des Mathematikunterrichts visualisieren. Das erste zeigt Ober- und Untersummen bis hin zum Riemannintegral. Daraus wird eine Sammlung mit Übersicht, Filter nach Jahrgangsstufen (G9, Klasse 5–13) und Schlagwortsuche.

## Operating Context
Öffnen per Link oder QR-Code. Bedienung mit dem Finger, am Beamer auch mit Maus und Tastatur.

## Capabilities and Constraints
- Oberfläche auf Deutsch, Dezimalkomma.
- Vorbereitete Beispiele per Fingertipp und Eingabe eigener Funktionsterme.
- Veröffentlicht wird über GitHub Pages mit GitHub Actions.
- Apps anderer KuK werden selbst gehostet (bevorzugt) oder verlinkt; aufgenommen werden sie nach Prüfung.
- Selbst gehostete Apps öffnen in der Rahmenseite `app/` (abgeschottetes `iframe`); verlinkte Apps werden nie eingebettet.
- Eigene Applets stehen unter CC BY-SA 4.0, Autorenangabe „J. Baldauf“.

## Product Principles
- Schlicht: Der mathematische Inhalt steht im Mittelpunkt.
- Die Bedienung am iPad ist einfach; nichts setzt Maus oder Bildschirmtastatur voraus.
- Gemeinsame Bausteine liegen in `shared/`, damit die Applets einheitlich bleiben.
