# Weber Connect

Barbecues et sondes Weber dans Gladys Assistant, via le cloud Weber.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes. Cherchez **Weber Connect**, cliquez sur **Installer** et attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **E-mail** et **Mot de passe** : le compte de votre application Weber Connect ;
- **URL de l'API** : l'adresse de base (https) de l'API du cloud Weber utilisée par votre compte. Weber ne publie pas d'API publique documentée : cette adresse est donc un réglage ;
- **Intervalle de rafraîchissement** : fréquence de lecture du cloud (30 s minimum, 60 s par défaut).

Enregistrez, puis utilisez **Tester la connexion** : elle indique combien d'appareils ont été trouvés. L'intégration nécessite internet (cloud uniquement).

## Utilisation

Ouvrez l'onglet de découverte et ajoutez vos appareils. Chaque appareil Weber fournit : la température ambiante, le niveau de batterie, et pour chaque sonde (jusqu'à quatre) sa température et sa température cible.

## Scènes et tableaux de bord

- **Déclencheurs** : _Température cible atteinte_ (une sonde a atteint sa cible, une fois par franchissement, avec l'appareil, la sonde, la température et la cible) et _Appareil hors ligne_.
- **Actions** : _Actualiser les appareils Weber_ (sorties : appareils trouvés, appareils hors ligne) et _Lire une sonde_ (sorties : température et cible).
- **Widget** _Appareils Weber_ : état de connexion, températures des sondes en direct et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-weber-connect/issues).
