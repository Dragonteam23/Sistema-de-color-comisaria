# 🛡️ S.I.P. Lomas — Sistema de Inteligencia Preventiva y Mapa de Calor Delictivo

![Estado del Proyecto](https://img.shields.io/badge/Estado-Prototipo%20Funcional%20(MVP)-blue?style=flat-square)
![Jurisdicción](https://img.shields.io/badge/Jurisdicción-Lomas%20de%20Zamora%2C%20BA-0f172a?style=flat-square)
![Stack](https://img.shields.io/badge/Tech-HTML5%20%7C%20Tailwind%20CSS%20%7C%20Leaflet.js-10b981?style=flat-square)

**S.I.P. Lomas** es una plataforma web de análisis geoespacial y gestión operativa diseñada para que el personal de guardia en comisarías y centros de monitoreo pueda registrar hechos delictivos de forma ágil y visualizar en tiempo real mapas de calor dinámicos en todo el partido de **Lomas de Zamora** (Lomas Centro, Banfield, Temperley, Turdera, Llavallol, Ingeniero Budge y Villa Fiorito).

El objetivo principal es transformar la carga tradicional de partes diarios en **inteligencia criminal accionable**, optimizando la asignación de patrulleros y operativos preventivos según franjas horarias, modalidades y jurisdicciones policiales (Comisarías 1ª a 10ª).

---

## ✨ Características Principales (MVP)

* **🔥 Mapa de Calor Dinámico (Heatmap):** Visualización georreferenciada de alta densidad con interpolación en tiempo real y conmutación entre vista de calor y marcadores individuales.
* **📋 Carga Rápida de Guardia en Comisaría:** Formulario institucional diseñado para asentar partes sin fricción operativa:
  * Selección directa de la esquina o intersección haciendo clic sobre el mapa (o mediante puntos de referencia rápidos).
  * Registro de N° de Sumario/Parte, Legajo del oficial cargador, Comisaría interviniente (1ª a 10ª) y horario exacto con detección automática de franja horaria.
  * Etiquetado táctico de *modus operandi* (uso de arma, vehículo de fuga, cantidad de sospechosos, etc.).
* **🎯 Filtros Tácticos Multivariable:** Segmentación instantánea por localidad, dependencia policial, tipología delictiva (*Motochorros/Arrebato, Robo Automotor, Entradera, Actitud Sospechosa, Vandalismo*), franja horaria y ventana temporal.
* **🚨 Sugerencias Automáticas de Despliegue:** Cálculo en tiempo real del **Top 3 de puntos críticos** con mayor concentración de incidentes y su franja horaria pico para orientar recorridos preventivos.
* **📖 Libro de Guardia Digital:** Bitácora cronológica interactiva sincronizada con el mapa que permite ubicar y auditar cada evento registrado.

---

## 🛠️ Stack Tecnológico

### Versión Prototipo (Actual)
* **Estructura & UI:** HTML5, CSS3, [Tailwind CSS](https://tailwindcss.com/) (interfaz *dark-mode* nativa pensada para salas de monitoreo y guardias nocturnas).
* **Motor Cartográfico:** [Leaflet.js](https://leafletjs.com/) + [Leaflet.heat](https://github.com/Leaflet/Leaflet.heat) con cartografía base *CartoDB Dark Matter* y respaldo automático de *OpenStreetMap*.
* **Lógica Cliente:** Vanilla JavaScript (ES6+), sin dependencias pesadas ni requerimientos de compilación para despliegue inmediato.

### Arquitectura Proyectada (Escalabilidad a Producción)
Para la fase de implementación institucional a gran escala, la arquitectura está pensada para migrar sin reescribir la lógica de negocio hacia:
* **Frontend:** React + Vite + Tailwind CSS compilado como **PWA** (instalable en terminales de guardia con soporte *offline*).
* **Backend & Base de Datos Geoespacial:** **Supabase (PostgreSQL + PostGIS)** con *Row Level Security (RLS)* para control estricto de acceso por roles (Oficial de Guardia, Jefe de Comisaría, Mando Central).
* **Auditoría:** Trazabilidad inmutable de cargas por legajo y timestamp.

---

## 🚀 Instalación y Uso Local

Al tratarse de un prototipo autocontenido, no requiere instalar paquetes ni configurar servidores complejos:

1. **Clonar el repositorio:**
   ```bash
   git clone [https://github.com/tu-usuario/sip-lomas-heatmap.git](https://github.com/tu-usuario/sip-lomas-heatmap.git)
   cd sip-lomas-heatmap
   ```

---

## Firebase Hosting

La configuración incluida publica únicamente el frontend compilado de Vite.

1. Iniciar sesión y seleccionar el proyecto de Firebase:
   ```bash
   npx firebase-tools login
   npx firebase-tools use --add
   ```
2. Previsualizar:
   ```bash
   npm run firebase:serve
   ```
3. Desplegar:
   ```bash
   npm run firebase:deploy
   ```

<<<<<<< HEAD
=======
Firebase Hosting no ejecuta el servidor Express ni el archivo SQLite de `server/`.

>>>>>>> 52681a19ca43652110cdba67610e1bedb26c8e77
## Firestore

El frontend usa Firebase Authentication y Firestore directamente. La colección utilizada es `incidents`.

Antes del primer uso:

1. Habilitar Firestore Database en Firebase Console.
2. En Authentication → Sign-in method, habilitar **Anonymous**.
3. Desplegar las reglas:
   ```bash
   npm run firebase:deploy:firestore
   ```
4. Desplegar frontend y reglas:
   ```bash
   npm run firebase:deploy
   ```

Las reglas actuales permiten lectura y escritura a usuarios autenticados. El sistema utiliza autenticación anónima como paso inicial, por lo que este acceso debe reemplazarse por usuarios/roles antes de un uso institucional.
