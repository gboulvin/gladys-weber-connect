# Weber Connect

Weber barbecues and probe thermometers in Gladys Assistant, through the Weber cloud.

## Installation

In Gladys, open **Integrations**, then the external integrations store. Search for **Weber Connect**, click **Install** and wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in:

- **Email** and **Password**: the account of your Weber Connect app;
- **API URL**: the base address (https) of the Weber cloud API your account uses. Weber publishes no documented public API, so this address is a setting;
- **Refresh interval**: how often the cloud is read (30 s minimum, 60 s by default).

Save, then use **Test the connection**: it tells how many devices were found. The integration needs an internet connection (cloud only).

## Usage

Open the discovery tab and add your devices. Each Weber device gives: the ambient temperature, the battery level, and for each probe (up to four) its temperature and its target temperature.

## Scenes and dashboards

- **Triggers**: _Target temperature reached_ (a probe reached its target, fired once per crossing, with the device, probe, temperature and target) and _Device offline_.
- **Actions**: _Refresh the Weber devices_ (outputs: devices found, devices offline) and _Read a probe_ (outputs: temperature and target).
- **Widget** _Weber devices_: connection state, live probe temperatures and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-weber-connect/issues).
