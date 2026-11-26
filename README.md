# VetRepro Beef AI
## Sistema Experto de Gestión de Eficiencia y Salud Reproductiva en Ganado Bovino de Carne

**VetRepro Beef AI** es un sistema experto interactivo y explicable concebido para la gestión zootécnica y médica de la reproducción en hatos de carne. Desarrollado como proyecto académico de Inteligencia Artificial Simbólica, integra la fisiología reproductiva bovina, la nutrición de rumiantes y el soporte para el diagnóstico diferencial veterinario.

---

### 1. ARQUITECTURA DEL SISTEMA Y DECISIONES TECNOLÓGICAS

El sistema sigue una arquitectura estricta sin frameworks externos ni dependencias de nube:

- **Frontend:**
  - `HTML5`: Marcado semántico y estructura accesible.
  - `CSS3`: Diseño responsivo con identidad visual zootécnica (verdes `#1b4d3e` y `#2d7657`, tipografía Inter, tarjetas y tablas dinámicas).
  - `Vanilla JavaScript`: Gestión de eventos, validaciones lógicas, cálculos fisiológicos en tiempo real, persistencia local y exportación/importación.
- **Backend Lógico:**
  - `Python 3` (`agente.py`): Motor de inferencia determinista basado en reglas encadenadas hacia adelante (*forward-chaining*), evaluación de riesgo heurístico y balance nutricional de materia seca.
- **Persistencia e Intercambio:**
  - `localStorage`: Conserva registros en el navegador cliente de manera persistente.
  - `datos_hato.json`: Formato estándar de intercambio de datos desde JavaScript hacia Python.
  - `resultado_agente.html`: Informe técnico exhaustivo generado por el motor de inferencia de Python, visualizable de forma autónoma o integrado en la web vía `<iframe>`.

---

### 2. ESTRUCTURA DE ARCHIVOS

```text
VetRepro_Beef_AI/
│
├── index.html              # Interfaz web principal con las tres herramientas integradas
├── styles.css              # Hoja de estilos con diseño profesional veterinario
├── app.js                  # Lógica de cliente, validaciones, monitoreo y exportador
├── agente.py               # Agente experto en Python (Módulos A, B, C)
│
├── datos_hato.json         # Archivo de intercambio con datos del censo ganadero
├── resultado_agente.html   # Reporte clínico generado por el agente Python
└── README.md               # Documentación e instrucciones operativas
```

---

### 3. COMPONENTES Y HERRAMIENTAS PRINCIPALES

#### Herramienta 1: Registro y Trazabilidad Reproductiva
- **11 campos de entrada:** Arete, Raza, Edad, Condición Corporal (1.0 - 5.0), Fecha Último Parto, Fecha Último Servicio/IA, Número de Servicios, Estado Reproductivo, Fecha Diagnóstico Gestación, Celo Posparto y Observaciones Clínicas.
- **Validaciones zootécnicas:** Prevención de aretes duplicados, restricción de fechas futuras en eventos ocurridos, coherencia biológica (fecha de servicio posterior al parto).
- **Cálculos automáticos en tiempo real:**
  - *Días Posparto (DPP):* Tiempo transcurrido desde el último parto.
  - *Fin de Periodo Voluntario de Espera (PVE):* Referencia estándar de 60 días.
  - *Días desde el Último Servicio.*
  - *Ventana de Diagnóstico por Ecografía:* 30 a 45 días post-servicio.
  - *Fecha Probable de Parto (FPP):* Estimada a 283 días únicamente si existe fecha de servicio válida.

#### Herramienta 2: Monitor de Eficiencia y Tablero de Alertas
Clasifica dinámicamente cada animal en tres niveles explicables:
- **Alerta Roja (Riesgo Alto):** CC < 2.5, más de 90 DPP sin celo registrado, o alteraciones clínicas patológicas explícitas (endometritis, metritis, etc.).
- **Alerta Amarilla (Seguimiento):** Servicio > 35 días sin diagnóstico de gestación, hembra repetidora (≥ 3 servicios), o diagnóstico de gestación pendiente.
- **Estado Verde (Normal):** Gestación confirmada o indicadores zootécnicos óptimos dentro del PVE.

#### Herramienta 3: Asistente Clínico de Diagnóstico Diferencial
Al seleccionar un animal con alerta, despliega:
1. Identificación y métricas clave.
2. Hallazgos específicos detectados.
3. Interpretación fisiológica del compromiso neuroendocrino (eje hipotálamo-hipófisis-gonadal).
4. Diagnóstico diferencial orientativo (sospechas clínicas fundamentadas).
5. Matriz de pruebas complementarias justificadas (ecografía transrectal, citología endometrial, perfil metabólico, serología para IBR/DVB/Leptospira/Neospora).
6. Recomendaciones zootécnicas de manejo.

#### Módulo de Nutrición: Balance de Materia Seca (MS)
Calcula el balance forrajero del hato:
- $\text{Requerimiento Total} = \text{Número de animales} \times \text{Consumo Individual (kg MS/día)}$
- $\text{Balance} = \text{MS Disponible Neta} - \text{Requerimiento Total}$
- $\text{Porcentaje de Cobertura} = (\text{MS Disponible} / \text{Requerimiento Total}) \times 100$

---

### 4. INSTRUCCIONES DE USO Y EJECUCIÓN PASO A PASO

#### Paso 1: Abrir la Aplicación Web
Abra el archivo `index.html` en cualquier navegador web moderno (Google Chrome, Firefox, Safari o Microsoft Edge). No requiere servidores locales.

#### Paso 2: Cargar o Registrar Animales
- Puede registrar animales manualmente mediante el formulario.
- O presionar el botón **"Cargar Datos de Prueba"** para instanciar los 6 casos de estudio zootécnicos preconfigurados.

#### Paso 3: Explorar el Tablero y el Asistente Clínico
- Filtre o busque animales por arete, estado reproductivo o nivel de alerta.
- Haga clic en el botón **"🩺 Analizar"** de cualquier animal para consultar su diagnóstico diferencial en la Herramienta 3.

#### Paso 4: Exportar los Datos para Python
Presione el botón **"Exportar Datos para Python"**. El navegador descargará automáticamente el archivo `datos_hato.json`. Asegúrese de ubicarlo en la misma carpeta donde reside `agente.py`.

#### Paso 5: Ejecutar el Agente Inteligente en Python
Abra su terminal o consola en la carpeta del proyecto y ejecute:

```bash
python agente.py datos_hato.json
```

El agente procesará los registros, ejecutará el motor de inferencia y generará el informe técnico:
`resultado_agente.html`

#### Paso 6: Visualizar el Reporte del Agente
- **Opción A:** En la aplicación web, presione **"Cargar Resultado del Agente"** y seleccione `resultado_agente.html`. Se desplegará dentro del visor integrado.
- **Opción B:** Abra directamente `resultado_agente.html` con doble clic en su navegador.

---

### 5. CASOS DE PRUEBA ZOOTÉCNICOS PRECONFIGURADOS

1. **DEMO-001 (Caso 1 - Vaca Normal):** Brahman Blanco, CC 3.25, 65 DPP, ciclando. Activa **Estado Verde**.
2. **DEMO-002 (Caso 2 - Riesgo Nutricional):** Brangus, CC 2.25 (< 2.5), 80 DPP. Activa **Alerta Roja** por riesgo de balance energético negativo (BEN).
3. **DEMO-003 (Caso 3 - Anestro Posparto):** Angus x Cebú, CC 2.75, 110 DPP sin celo observado. Activa **Alerta Roja** por retraso reproductivo.
4. **DEMO-004 (Caso 4 - Vaca Repetidora):** Nelore, CC 3.0, 3 servicios acumulados, estado vacía. Activa **Alerta Amarilla** (síndrome de vaca repetidora).
5. **DEMO-005 (Caso 5 - Servicio Pendiente de Diagnóstico):** Simmental x Cebú, CC 3.0, 40 días post-IA sin confirmación. Activa **Alerta Amarilla** por ventana de ecografía abierta.
6. **DEMO-006 (Caso 6 - Gestación Confirmada):** Brahman Rojo, CC 3.25, preñez confirmada por ultrasonografía. Activa **Estado Verde**.

---

### 6. FUNDAMENTACIÓN TEÓRICA DEL MOTOR EXPERTO

El motor implementado en `agente.py` utiliza **IA Simbólica Explicable**:
- **Reglas Explícitas:** Cada decisión se asocia a un identificador único (`REG-NUT-001`, `REG-REP-002`, etc.) con condiciones biológicas verificables.
- **Puntuación Heurística vs Probabilidad:** El sistema calcula un puntaje de riesgo de 0 a 100 puntos basado en pesos zootécnicos ponderados, dejando en claro que se trata de un índice heurístico y no de una probabilidad estadística empírica.
- **Responsabilidad Profesional:** Todo informe emitido incluye la advertencia deontológica de que la IA actúa como soporte a la decisión zootécnica y no reemplaza la inspección clínica veterinaria presencial.
