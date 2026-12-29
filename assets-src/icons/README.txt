WETTER-ICONS – A / C
===================
32 SVG-Dateien, je 16 identische Wetterzustände pro Stil.
A = feine Kontur, C = einfarbige Flächen.
Einheitliches viewBox-Raster 0 0 64 64, transparenter Hintergrund.
Je Stil zusätzlich 32 PNG-Dateien (128 x 128 px, transparent):
PNG_128_dark = dunkle Symbole (#293B4B) für helle Hintergründe.
PNG_128_light = helle Symbole (#F3F5F7) für dunkle Hintergründe.

Die Dateinamen sind in beiden Stilen identisch, sodass ein Wechsel
einfach über den Ordnernamen möglich ist.

SVG-Verwendung (HTML, CSS, JS, React, Vue und andere):
<img src="A_Kontur/SVG/sunny.svg" width="32" height="32" alt="Sonnig">

Inline-SVG: Die Symbole verwenden currentColor. Die optische Farbe kann
über CSS color gesetzt werden. Bei externer Einbindung mit <img> wird die
CSS-Textfarbe des umgebenden Elements nicht in das SVG vererbt.
Dafür entweder die PNG-Varianten verwenden, das SVG inline einbinden
oder die Farbe innerhalb der SVG-Datei ändern.

SVG-Sprite:
<svg viewBox="0 0 64 64" width="32" height="32" style="color:#293b4b">
  <use href="A_Kontur/weather-sprite.svg#sunny"></use>
</svg>
Hinweis: Externe Sprites müssen in der Regel vom gleichen Origin
über einen Webserver bereitgestellt werden.

Vorschau.svg zeigt alle 16 Zustände pro Stil.
