# Weber Connect

Weber-Grills und Fleischthermometer in Gladys Assistant, über die Weber-Cloud.

## Installation

Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen. Suchen Sie **Weber Connect**, klicken Sie auf **Installieren** und warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und füllen Sie aus:

- **E-Mail** und **Passwort**: das Konto Ihrer Weber-Connect-App;
- **API-URL**: die Basisadresse (https) der Weber-Cloud-API, die Ihr Konto verwendet. Weber veröffentlicht keine dokumentierte öffentliche API, daher ist diese Adresse eine Einstellung;
- **Aktualisierungsintervall**: wie oft die Cloud gelesen wird (mindestens 30 s, standardmäßig 60 s).

Speichern Sie und nutzen Sie dann **Verbindung testen**: Es zeigt, wie viele Geräte gefunden wurden. Die Integration benötigt Internet (nur Cloud).

## Nutzung

Öffnen Sie den Tab für die Geräteerkennung und fügen Sie Ihre Geräte hinzu. Jedes Weber-Gerät liefert: die Umgebungstemperatur, den Akkustand und für jeden Fühler (bis zu vier) seine Temperatur und seine Zieltemperatur.

## Szenen und Dashboards

- **Auslöser**: _Zieltemperatur erreicht_ (ein Fühler hat sein Ziel erreicht, einmal pro Überschreitung, mit Gerät, Fühler, Temperatur und Ziel) und _Gerät offline_.
- **Aktionen**: _Weber-Geräte aktualisieren_ (Ausgaben: gefundene Geräte, Geräte offline) und _Fühler auslesen_ (Ausgaben: Temperatur und Ziel).
- **Widget** _Weber-Geräte_: Verbindungsstatus, Fühlertemperaturen live und eine Schaltfläche zum Aktualisieren.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-weber-connect/issues).
