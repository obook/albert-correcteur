## Auguste v1.4.1

Cette version corrige des erreurs de la vérification et de la traduction.

### Vérification

- Dans Firefox et Chromium, modifier un texte qui contient des lignes vides décalait les corrections ou en faisait disparaître.
- Dans Firefox et Chromium, le badge affichait la coche même quand la vérification avait échoué. Il reste maintenant gris.

### Traduction

- Un texte court en espagnol pouvait être pris pour du français et revenir sans traduction.
- Changer vite de langue pouvait afficher la mauvaise traduction.
- Revenir à une langue déjà traduite l'affiche aussitôt, tant que la fenêtre est ouverte.

### Modèles

- Quand le grand modèle est saturé, le modèle de secours reçoit la consigne faite pour lui.
- Sur un autre serveur qu'Albert, le modèle "openai/gpt-oss-120b" fonctionne.

### Téléchargements

- Firefox : extension signée par Mozilla (.xpi)
- Thunderbird : extension non signée (-non-signe.xpi)
- Chromium : [Chrome Web Store](https://chromewebstore.google.com/detail/albert-correcteur/fgmcgbjfopmllhhbfimobcnkgobdpbfa), ou archive non signée (-non-signe.zip) à charger en mode développeur
