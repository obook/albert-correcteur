#!/bin/bash
# Construit le paquet d'extension pour une cible donnée.
#
# Cibles :
#   firefox      -> release-firefox/auguste-firefox-non-signe.xpi
#   thunderbird  -> release-thunderbird/auguste-thunderbird-non-signe.xpi
#   chromium        -> release-chromium/auguste-chromium-non-signe.zip
#                   + release-chromium/auguste-chromium/ (dossier à charger)
#   tout         -> les trois (valeur par défaut si aucun argument)
#
# Chaque paquet est assemblé en empilant des dossiers sources : le code partagé
# d'abord, les fichiers spécifiques ensuite (qui écrasent en cas de conflit).
#
# Usage : ./build.sh [firefox|thunderbird|chromium|tout]

# Interrompre le script à la première erreur : sans cela, un cp ou un
# zip en échec produirait une archive incomplète sans le signaler.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

usage() {
    echo "Usage : ./build.sh [firefox|thunderbird|chromium|tout]"
    echo "Sans argument, les trois cibles sont construites."
}

construire() {
    local cible="$1" sources out_dir build_dir out src

    case "$cible" in
        firefox)
            sources="sources-commun sources-firefox"
            out_dir="release-firefox"
            build_dir=".build-firefox"
            out="$out_dir/auguste-firefox-non-signe.xpi"
            ;;
        thunderbird)
            sources="sources-commun sources-thunderbird"
            out_dir="release-thunderbird"
            build_dir=".build-thunderbird"
            out="$out_dir/auguste-thunderbird-non-signe.xpi"
            ;;
        chromium)
            # sources-firefox apporte la logique content/UI, agnostique du
            # navigateur ; sources-chromium passe en dernier et écrase le manifest
            # Firefox par les overrides MV3 (service worker, shim browser.*).
            # Le dossier d'assemblage est conservé : il sert au chargement en
            # mode développeur dans chrome://extensions.
            sources="sources-commun sources-firefox sources-chromium"
            out_dir="release-chromium"
            build_dir="$out_dir/auguste-chromium"
            out="$out_dir/auguste-chromium-non-signe.zip"
            ;;
    esac

    for src in $sources; do
        if [ ! -d "$src" ]; then
            echo "Erreur : le dossier $src/ est introuvable."
            exit 1
        fi
    done

    # Nettoyer et préparer le dossier d'assemblage
    rm -rf "$build_dir"
    mkdir -p "$build_dir" "$out_dir"

    for src in $sources; do
        cp -r "$src"/* "$build_dir"/
    done

    # Créer l'archive (un .xpi est un simple fichier ZIP)
    rm -f "$out"
    (cd "$build_dir" && zip -r "$SCRIPT_DIR/$out" . -x ".*")

    [ "$cible" = "chromium" ] || rm -rf "$build_dir"

    echo ""
    case "$cible" in
        firefox)
            echo "Extension packagée : $out"
            echo ""
            echo "Pour installer dans Firefox :"
            echo "  1. Ouvrir about:addons"
            echo "  2. Roue dentée -> Installer un module depuis un fichier..."
            echo "  3. Sélectionner auguste-firefox-non-signe.xpi"
            ;;
        thunderbird)
            echo "Extension packagée : $out"
            echo ""
            echo "Pour installer dans Thunderbird :"
            echo "  1. Ouvrir le gestionnaire de modules (Menu > Modules complémentaires)"
            echo "  2. Roue dentée -> Installer un module depuis un fichier..."
            echo "  3. Sélectionner auguste-thunderbird-non-signe.xpi"
            ;;
        chromium)
            echo "Extension assemblée (dossier) : $build_dir"
            echo "Paquet Chrome Web Store (.zip) : $out"
            echo ""
            echo "Pour tester dans Chromium :"
            echo "  1. Ouvrir chrome://extensions"
            echo "  2. Activer le \"Mode développeur\" (en haut à droite)"
            echo "  3. \"Charger l'extension non empaquetée\" -> sélectionner :"
            echo "     $SCRIPT_DIR/$build_dir"
            echo ""
            echo "Pour publier : envoyer $out sur le Chrome Web Store."
            ;;
    esac
}

# Sans argument : construire les trois cibles.
case "${1:-tout}" in
    firefox|thunderbird|chromium)
        construire "$1"
        ;;
    tout|tous)
        construire firefox
        construire thunderbird
        construire chromium
        ;;
    *)
        usage
        exit 1
        ;;
esac
