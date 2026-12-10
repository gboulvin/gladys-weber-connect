# Weber Connect

Barbacoas y sondas Weber en Gladys Assistant, a través de la nube de Weber.

## Instalación

En Gladys, abra **Integraciones** y luego la tienda de integraciones externas. Busque **Weber Connect**, haga clic en **Instalar** y espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Correo electrónico** y **Contraseña**: la cuenta de su aplicación Weber Connect;
- **URL de la API**: la dirección base (https) de la API de la nube de Weber que usa su cuenta. Weber no publica una API pública documentada, por lo que esta dirección es un ajuste;
- **Intervalo de actualización**: frecuencia de lectura de la nube (mínimo 30 s, 60 s por defecto).

Guarde y use **Probar la conexión**: indica cuántos dispositivos se encontraron. La integración necesita internet (solo nube).

## Uso

Abra la pestaña de descubrimiento y añada sus dispositivos. Cada dispositivo Weber ofrece: la temperatura ambiente, el nivel de batería y, por cada sonda (hasta cuatro), su temperatura y su temperatura objetivo.

## Escenas y paneles

- **Disparadores**: _Temperatura objetivo alcanzada_ (una sonda alcanzó su objetivo, una vez por cruce, con el dispositivo, la sonda, la temperatura y el objetivo) y _Dispositivo sin conexión_.
- **Acciones**: _Actualizar los dispositivos Weber_ (salidas: dispositivos encontrados, sin conexión) y _Leer una sonda_ (salidas: temperatura y objetivo).
- **Widget** _Dispositivos Weber_: estado de conexión, temperaturas de las sondas en directo y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-weber-connect/issues).
