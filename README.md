# WAITS Explorer

WAITS Explorer is an interactive 3D guide to a station that monitors water quality. Four probes beneath the floating case measure pH, electrical conductivity, dissolved oxygen and temperature. Inside the case, electronics collect the readings and send them by radio to a receiver on shore.

**[Open WAITS Explorer in your browser](https://waits-explorer.vercel.app/)**

[![The open yellow WAITS station in the Explorer, with the battery, four sensor circuits and solar charge controller visible inside](docs/images/open-station.jpg)](https://waits-explorer.vercel.app/?view=assembly)

## Explore the station

| Screen | What you can do |
| --- | --- |
| [Home](https://waits-explorer.vercel.app/) | See the river setting at Ilha do Pavão in Brazil’s Jacuí Delta. Choose English or Portuguese and select **Explore** to open the station model. |
| [Explore](https://waits-explorer.vercel.app/?view=assembly) | Rotate the station to see the solar panel and antenna on the lid. Open the case to find the battery and electronics, or use **View probes** to look underneath. Select an installed part to see where it fits. |
| [Components](https://waits-explorer.vercel.app/components/) | Inspect individual parts on a virtual workbench. Open the solar charge controller to learn how it regulates power from the panel to the battery, then select **Show in assembly** to find it inside the case. |
| [Calibration guide](https://waits-explorer.vercel.app/build/) | Use a simulated phone to connect to the station, select a probe and watch its reading settle before confirming the calibration. The phone uses the station’s Portuguese dashboard. All readings are simulated, so you can practice without hardware. |

## What the four probes measure

- **pH** tells you how acidic or alkaline the water is. On the bench, match the probe to solutions with known pH values of 7, 4 and 10.
- **Electrical conductivity** measures how easily water carries an electric current, which depends on the dissolved ions. Try a dry reading, then use a solution of known conductivity.
- **Dissolved oxygen** measures the oxygen available in the water for fish and other aquatic life. Practice with the probe exposed to air or in a zero-oxygen solution.
- **Temperature** measures how warm the water is. Enter a known temperature in degrees Celsius on the simulated phone and compare it with the probe reading.

## The field project

The Water Quality Information System (WAITS) team tested its floating prototype at Ilha do Pavão. The Explorer models the photographed station, with estimated case dimensions and illustrative probe positions.

## Credits and citation

> WAITS contributors. (2026). *[WAITS Explorer](https://github.com/alexandrertav/waits-project/releases/tag/v0.2.0)* (Version 0.2.0) [Computer software].

The Explorer code is available under the [MIT License](LICENSE). For setup, tests and third-party licenses, see the [developer guide](docs/development.md).
