/**
 * VetRepro Beef AI - Aplicación Principal en Vanilla JavaScript
 * Sistema Inteligente de Gestión de Eficiencia y Salud Reproductiva en Ganado de Carne
 * 
 * Módulos integrados:
 * 1. Configuración y Umbrales Fisiológicos Centralizados.
 * 2. Herramienta 1: Registro, Validaciones y Cálculos Fisiológicos Automáticos.
 * 3. Herramienta 2: Monitor de Eficiencia y Tablero de Alertas (Roja, Amarilla, Verde).
 * 4. Herramienta 3: Asistente Clínico de Diagnóstico Diferencial Experto.
 * 5. Módulo de Nutrición: Balance de Materia Seca (MS).
 * 6. Integración con Python: Exportación de datos_hato.json y Carga de resultado_agente.html.
 * 7. Gestión de Casos de Prueba Ficticios y Persistencia en localStorage.
 */

// =============================================================================
// 1. CONFIGURACIÓN Y UMBRALES FISIOLÓGICOS CENTRALIZADOS
// =============================================================================
const VET_CONFIG = {
  // Constantes fisiológicas bovinas (ganado de carne)
  DIAS_GESTACION_BOVINA: 283,          // Duración gestacional de referencia (días)
  PERIODO_VOLUNTARIO_ESPERA: 60,       // PVE recomendado estándar (días)
  VENTANA_ECOGRAFIA_MIN: 30,           // Inicio de ventana óptima ecografía (días)
  VENTANA_ECOGRAFIA_MAX: 45,           // Fin de ventana temprana de ecografía (días)
  
  // Umbrales de alertas zootécnicas
  UMBRAL_CC_CRITICA: 2.5,              // CC < 2.5 = Alerta Roja (Riesgo Nutricional/Metabólico)
  UMBRAL_DPP_ANESTRO: 90,              // > 90 DPP sin celo = Alerta Roja
  UMBRAL_SERVICIOS_REPETIDORA: 3,      // >= 3 servicios sin concepción = Alerta Amarilla
  UMBRAL_DIAS_DIAGNOSTICO_PENDIENTE: 35,// > 35 días post-servicio sin confirmación = Alerta Amarilla
  
  // Claves de localStorage
  STORAGE_KEY_ANIMALS: "vetrepro_beef_animals_v1",
  STORAGE_KEY_NUTRITION: "vetrepro_beef_nutrition_v1"
};

// =============================================================================
// 2. CASOS DE PRUEBA OFICIALES (FICTICIOS CON PROPÓSITO ACADÉMICO)
// =============================================================================
function getDemoAnimals() {
  const today = new Date();
  
  function getPastDate(daysAgo) {
    const d = new Date(today);
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().split("T")[0];
  }

  return [
    {
      arete: "DEMO-001",
      raza: "Brahman Blanco",
      edad: 4.5,
      condicionCorporal: 3.25,
      fechaParto: getPastDate(65),
      fechaServicio: "",
      numeroServicios: 0,
      estadoReproductivo: "Ciclando",
      fechaDiagnosticoGestacion: "",
      celoPosparto: "Si",
      observaciones: "Vaca ciclando con buen tono uterino. Presentó celo evidente a los 55 DPP. Fisiología adecuada.",
      isDemo: true
    },
    {
      arete: "DEMO-002",
      raza: "Brangus",
      edad: 5.0,
      condicionCorporal: 2.25, // CC crítica < 2.5
      fechaParto: getPastDate(80),
      fechaServicio: "",
      numeroServicios: 0,
      estadoReproductivo: "Posparto",
      fechaDiagnosticoGestacion: "",
      celoPosparto: "No",
      observaciones: "Pérdida marcada de masa muscular, pelaje hirsuto. Alta sospecha de balance energético negativo posparto.",
      isDemo: true
    },
    {
      arete: "DEMO-003",
      raza: "Angus x Cebú",
      edad: 6.0,
      condicionCorporal: 2.75,
      fechaParto: getPastDate(110), // > 90 DPP sin celo
      fechaServicio: "",
      numeroServicios: 0,
      estadoReproductivo: "Posparto",
      fechaDiagnosticoGestacion: "",
      celoPosparto: "No",
      observaciones: "Más de 110 días posparto sin manifestaciones estrales observadas por los vaqueros.",
      isDemo: true
    },
    {
      arete: "DEMO-004",
      raza: "Nelore",
      edad: 3.5,
      condicionCorporal: 3.0,
      fechaParto: getPastDate(140),
      fechaServicio: getPastDate(22),
      numeroServicios: 3, // Repetidora (>= 3 servicios)
      estadoReproductivo: "Vacía",
      fechaDiagnosticoGestacion: "",
      celoPosparto: "Si",
      observaciones: "Tres servicios por IATF y monta natural sin éxito. Retorna a celo a intervalos regulares.",
      isDemo: true
    },
    {
      arete: "DEMO-005",
      raza: "Simmental x Cebú",
      edad: 4.0,
      condicionCorporal: 3.0,
      fechaParto: getPastDate(120),
      fechaServicio: getPastDate(40), // 40 días post-servicio sin confirmación
      numeroServicios: 1,
      estadoReproductivo: "Inseminada",
      fechaDiagnosticoGestacion: "",
      celoPosparto: "Si",
      observaciones: "Inseminada hace 40 días; ventana de ecografía abierta y pendiente de evaluación.",
      isDemo: true
    },
    {
      arete: "DEMO-006",
      raza: "Brahman Rojo",
      edad: 5.5,
      condicionCorporal: 3.25,
      fechaParto: getPastDate(160),
      fechaServicio: getPastDate(75),
      numeroServicios: 1,
      estadoReproductivo: "Gestante confirmada",
      fechaDiagnosticoGestacion: getPastDate(30), // Confirmada
      celoPosparto: "Si",
      observaciones: "Gestación confirmada por ultrasonografía transrectal (feto viable con latido cardíaco).",
      isDemo: true
    }
  ];
}

// =============================================================================
// 3. ESTADO GLOBAL DE LA APLICACIÓN
// =============================================================================
let hatoList = [];
let selectedAnimalIndex = -1;

// =============================================================================
// 4. FUNCIONES DE FECHA Y CÁLCULOS FISIOLÓGICOS AUXILIARES
// =============================================================================
function parseDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split("-");
  if (parts.length !== 3) return null;
  return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
}

function formatDate(dateObj) {
  if (!dateObj || isNaN(dateObj.getTime())) return "N/A";
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function diffDays(targetDate, baseDate = new Date()) {
  if (!targetDate) return null;
  const t = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
  const b = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  const diffMs = b.getTime() - t.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

function addDays(baseDate, days) {
  if (!baseDate) return null;
  const res = new Date(baseDate);
  res.setDate(res.getDate() + days);
  return res;
}

/**
 * Realiza todos los cálculos fisiológicos automáticos exigidos por la sección 5:
 * A. Días posparto (DPP)
 * B. Fin de Periodo Voluntario de Espera (PVE)
 * C. Días desde último servicio
 * D. Ventana de diagnóstico de gestación (30-45 días)
 * E. Fecha probable de parto (FPP) (283 días)
 */
function calcularIndicadoresFisiologicos(animal) {
  const fechaParto = parseDate(animal.fechaParto);
  const fechaServicio = parseDate(animal.fechaServicio);
  const now = new Date();

  // A. Días posparto
  const dpp = fechaParto ? diffDays(fechaParto, now) : null;

  // B. Fin PVE (60 días post-parto)
  const finPVE = fechaParto ? addDays(fechaParto, VET_CONFIG.PERIODO_VOLUNTARIO_ESPERA) : null;

  // C. Días desde servicio
  const diasServicio = fechaServicio ? diffDays(fechaServicio, now) : null;

  // D. Ventana ecografía (30 a 45 días post-servicio)
  let ventanaEcoInicio = null;
  let ventanaEcoFin = null;
  if (fechaServicio) {
    ventanaEcoInicio = addDays(fechaServicio, VET_CONFIG.VENTANA_ECOGRAFIA_MIN);
    ventanaEcoFin = addDays(fechaServicio, VET_CONFIG.VENTANA_ECOGRAFIA_MAX);
  }

  // E. Fecha probable de parto (FPP)
  // IMPORTANTE: Solo se calcula si hay fecha de servicio válida
  let fppEstimada = null;
  if (fechaServicio) {
    fppEstimada = addDays(fechaServicio, VET_CONFIG.DIAS_GESTACION_BOVINA);
  }

  return {
    dpp,
    finPVE,
    diasServicio,
    ventanaEcoInicio,
    ventanaEcoFin,
    fppEstimada
  };
}

// =============================================================================
// 5. MOTOR DE CLASIFICACIÓN DE ALERTAS (HERRAMIENTA 2)
// =============================================================================
/**
 * Evalúa el animal según las reglas de negocio veterinarias:
 * - ALERTA ROJA (Riesgo Alto): CC < 2.5, > 90 DPP sin celo, o alteraciones clínicas severas.
 * - ALERTA AMARILLA (Seguimiento): Servicio > 35 días sin confirmación, >= 3 servicios repetidora, diagnóstico pendiente.
 * - ESTADO VERDE (Normal): Gestación confirmada o parámetros zootécnicos óptimos sin alertas pendientes.
 */
function evaluarAlertasAnimal(animal) {
  const calc = calcularIndicadoresFisiologicos(animal);
  const cc = parseFloat(animal.condicionCorporal) || 0;
  const servicios = parseInt(animal.numeroServicios, 10) || 0;
  const estado = animal.estadoReproductivo;
  const obs = (animal.observaciones || "").toLowerCase();

  const motivosRojos = [];
  const motivosAmarillos = [];

  // --- REGLAS ROJAS ---
  // Regla 1: Condición corporal crítica
  if (cc < VET_CONFIG.UMBRAL_CC_CRITICA) {
    motivosRojos.push(`Condición corporal baja (${cc.toFixed(2)} < 2.50). Riesgo de Balance Energético Negativo (BEN).`);
  }

  // Regla 2: DPP prolongado sin celo
  if (calc.dpp !== null && calc.dpp > VET_CONFIG.UMBRAL_DPP_ANESTRO && animal.celoPosparto === "No" && estado !== "Gestante confirmada") {
    motivosRojos.push(`Retraso reproductivo: ${calc.dpp} DPP sin manifestación de celo (posible anestro posparto).`);
  }

  // Regla Clínica: Signos patológicos explícitos
  const terminosCriticos = ["endometritis", "metritis", "quiste", "piometra", "aborto", "infeccion", "flujo purulento", "secrecion purulenta"];
  terminosCriticos.forEach(term => {
    if (obs.includes(term)) {
      motivosRojos.push(`Hallazgo clínico sugestivo registrado en observaciones: "${term.toUpperCase()}".`);
    }
  });

  // --- REGLAS AMARILLAS ---
  // Regla 3: Servicio > 35 días sin confirmación de gestación
  if (calc.diasServicio !== null && calc.diasServicio > VET_CONFIG.UMBRAL_DIAS_DIAGNOSTICO_PENDIENTE && estado !== "Gestante confirmada") {
    motivosAmarillos.push(`Servicio realizado hace ${calc.diasServicio} días sin confirmación de preñez registrada.`);
  }

  // Regla 4: Vaca repetidora (>= 3 servicios)
  if (servicios >= VET_CONFIG.UMBRAL_SERVICIOS_REPETIDORA && estado !== "Gestante confirmada") {
    motivosAmarillos.push(`Vaca repetidora con ${servicios} servicios registrados sin confirmación de gestación.`);
  }

  // Regla 5: Estado inseminada con más de 30 días sin ecografía
  if (estado === "Inseminada" && calc.diasServicio !== null && calc.diasServicio >= VET_CONFIG.VENTANA_ECOGRAFIA_MIN && !animal.fechaDiagnosticoGestacion) {
    if (!motivosAmarillos.some(m => m.includes("Servicio realizado hace"))) {
      motivosAmarillos.push(`En ventana de ultrasonografía (${calc.diasServicio} días post-IA); diagnóstico pendiente.`);
    }
  }

  // Regla 6: Más de 60 DPP (Fin de PVE) y aún sin primer servicio
  if (calc.dpp !== null && calc.dpp > VET_CONFIG.PERIODO_VOLUNTARIO_ESPERA && servicios === 0 && estado !== "Gestante confirmada" && motivosRojos.length === 0) {
    motivosAmarillos.push(`Periodo Voluntario de Espera superado (${calc.dpp} DPP) sin servicios registrados.`);
  }

  // --- DECISIÓN DE NIVEL ---
  if (motivosRojos.length > 0) {
    return {
      nivel: "ROJA",
      badgeClass: "badge-danger",
      rowClass: "row-red",
      motivos: motivosRojos,
      motivoPrincipal: motivosRojos[0]
    };
  }

  if (motivosAmarillos.length > 0) {
    return {
      nivel: "AMARILLA",
      badgeClass: "badge-warning",
      rowClass: "row-yellow",
      motivos: motivosAmarillos,
      motivoPrincipal: motivosAmarillos[0]
    };
  }

  // --- ESTADO VERDE ---
  if (estado === "Gestante confirmada") {
    return {
      nivel: "VERDE",
      badgeClass: "badge-normal",
      rowClass: "",
      motivos: ["Gestación confirmada y registrada satisfactoriamente."],
      motivoPrincipal: "Gestante confirmada"
    };
  }

  // Verificación de integridad para estado verde en no gestantes
  if (calc.dpp !== null && calc.dpp <= VET_CONFIG.PERIODO_VOLUNTARIO_ESPERA) {
    return {
      nivel: "VERDE",
      badgeClass: "badge-normal",
      rowClass: "",
      motivos: [`En Periodo Voluntario de Espera normal (${calc.dpp} / ${VET_CONFIG.PERIODO_VOLUNTARIO_ESPERA} DPP).`],
      motivoPrincipal: "PVE en curso (Normal)"
    };
  }

  return {
    nivel: "VERDE",
    badgeClass: "badge-normal",
    rowClass: "",
    motivos: ["Parámetros zootécnicos evaluados dentro de rangos normales de control."],
    motivoPrincipal: "Sin alertas activas"
  };
}

// =============================================================================
// 6. ASISTENTE CLÍNICO DE DIAGNÓSTICO DIFERENCIAL (HERRAMIENTA 3)
// =============================================================================
/**
 * Genera el análisis clínico individual exhaustivo para animales con alerta roja o amarilla:
 * - Identificación, estado, CC, DPP, servicios.
 * - Hallazgos registrados.
 * - Interpretación fisiológica.
 * - Diagnóstico diferencial orientativo.
 * - Matriz de pruebas complementarias con justificación.
 * - Recomendaciones de manejo zootécnico.
 */
function generarAnalisisClinico(animal) {
  const calc = calcularIndicadoresFisiologicos(animal);
  const alerta = evaluarAlertasAnimal(animal);
  const cc = parseFloat(animal.condicionCorporal) || 0;
  const servicios = parseInt(animal.numeroServicios, 10) || 0;
  const obs = animal.observaciones || "Sin observaciones previas.";

  const hallazgos = [...alerta.motivos];
  const diferenciales = [];
  const pruebas = [];
  const recomendaciones = [];
  let interpretacion = "";

  // 1. Análisis de Condición Corporal Baja (Regla 1)
  if (cc < VET_CONFIG.UMBRAL_CC_CRITICA) {
    interpretacion += `La condición corporal de ${cc.toFixed(2)} evidencia una marcada movilización de reservas adiposas y proteicas. En vacas de carne, el Balance Energético Negativo (BEN) suprime la secreción pulsátil de GnRH a nivel hipotalámico y reduce la liberación de LH y FSH hipofisiarias, impidiendo el crecimiento folicular final y la ovulación. `;
    
    diferenciales.push({
      sospecha: "Anestro Nutricional por Balance Energético Negativo (BEN)",
      explicacion: "Falla de ovulación por subnutrición energética o proteica en posparto temprano o sequía."
    });
    diferenciales.push({
      sospecha: "Enfermedades Sistémicas y Parasitismo Crónico",
      explicacion: "Cargas parasitarias gastrointestinales severas o fasciolosis hepática que comprometen la asimilación de nutrientes."
    });
    diferenciales.push({
      sospecha: "Trastornos Metabólicos Subclínicos",
      explicacion: "Déficit de precursores gluconeogénicos y elevación de ácidos grasos no esterificados (NEFA)."
    });

    pruebas.push({
      nombre: "Evaluación Nutricional y Aforo de Potrero",
      prioridad: "Alta",
      justificacion: "Cuantificar disponibilidad y calidad de Materia Seca (MS) y suplementación mineral."
    });
    pruebas.push({
      nombre: "Perfil Metabólico (NEFA, BHB, Albúmina)",
      prioridad: "Media",
      justificacion: "Evaluar grado de lipomovilización hepática y suficiencia proteica circulante."
    });
    pruebas.push({
      nombre: "Coprología Cuantitativa",
      prioridad: "Media",
      justificacion: "Descartar parasitismo gastrointestinal o hepático determinante de emaciación."
    });

    recomendaciones.push("Implementar loteo diferencial para vacas con CC < 2.5 con suplementación estratégica proteico-energética.");
    recomendaciones.push("Evitar protocolos hormonales de sincronización hasta recuperar CC mínima de 2.75 para asegurar respuesta folicular.");
  }

  // 2. Análisis de Intervalo Posparto Prolongado (>90 DPP sin celo) (Regla 2)
  if (calc.dpp !== null && calc.dpp > VET_CONFIG.UMBRAL_DPP_ANESTRO && animal.celoPosparto === "No" && animal.estadoReproductivo !== "Gestante confirmada") {
    interpretacion += `El intervalo de ${calc.dpp} días posparto sin celo reportado excede holgadamente la meta zootécnica de lograr un ternero por vaca por año (periodo interparto ≤ 365 días). Puede reflejar anestro verdadero (ovarios estáticos/acinesia) o anestro de comportamiento (celos silentes no detectados en potrero). `;

    diferenciales.push({
      sospecha: "Anestro Posparto Prolongado / Acinesia Ovárica",
      explicacion: "Inactividad gonadal con ausencia de ondas foliculares dominantes u ovulación."
    });
    diferenciales.push({
      sospecha: "Celo Silente o Falla de Detección de Estro",
      explicacion: "La vaca ovula normalmente pero los signos estrales son nocturnos, de corta duración o poco intensos."
    });
    diferenciales.push({
      sospecha: "Patología Uterina Subclínica (Endometritis)",
      explicacion: "Involución uterina incompleta o infección que altera la liberación de Prostaglandina F2α (PGF2α)."
    });

    pruebas.push({
      nombre: "Ultrasonografía Transrectal Ovárica y Uterina",
      prioridad: "Crítica",
      justificacion: "Diferenciar presencia de cuerpo lúteo (ciclicidad activa) vs folículos atrésicos o quistes."
    });
    pruebas.push({
      nombre: "Examen Ginecológico con Vaginoscopio",
      prioridad: "Alta",
      justificacion: "Inspeccionar cérvix y fondo de saco vaginal para descartar descargas mucopurulentas."
    });

    recomendaciones.push("Realizar ecografía ginecológica para clasificar estructura ovárica y definir si requiere protocolo IATF con dispositivo de progesterona o PGF2α.");
    recomendaciones.push("Optimizar la rutina de observación de celos (dos veces al día, mínimo 45 minutos al amanecer y atardecer).");
  }

  // 3. Análisis de Vaca Repetidora (>= 3 servicios) (Regla 3)
  if (servicios >= VET_CONFIG.UMBRAL_SERVICIOS_REPETIDORA && animal.estadoReproductivo !== "Gestante confirmada") {
    interpretacion += `La recurrencia de ${servicios} servicios sin lograr gestación califica al animal como síndrome de 'vaca repetidora' (Repeat Breeder). Ello indica fallas en la fertilización o mortalidad embrionaria temprana/tardía antes o después del reconocimiento materno de la preñez (día 16-17). `;

    diferenciales.push({
      sospecha: "Falla de Momento de Inseminación o Detección de Celo",
      explicacion: "Inseminación demasiado temprana o tardía respecto a la ovulación real de la hembra."
    });
    diferenciales.push({
      sospecha: "Mortalidad Embrionaria Temprana por Infecciones Reproductivas",
      explicacion: "Patógenos abortivos/reproductivos (IBR, DVB, Leptospira hardjo-bovis, Campylobacter fetus)."
    });
    diferenciales.push({
      sospecha: "Calidad Seminal o Técnica de Inseminación",
      explicacion: "Pérdida de motilidad espermática por fallas en cadena de frío o depósito inadecuado del semen."
    });

    pruebas.push({
      nombre: "Serología para Enfermedades Infecciosas Reproductivas",
      prioridad: "Alta",
      justificacion: "Titulación de anticuerpos para IBR, DVB, Leptospirosis y Neosporosis caninum."
    });
    pruebas.push({
      nombre: "Evaluación Citológica Uterina (Cytobrush)",
      prioridad: "Media",
      justificacion: "Descartar endometritis citológica subclínica (>5% neutrófilos)."
    });
    pruebas.push({
      nombre: "Auditoría de Protocolo de IA y Calidad de Pajillas",
      prioridad: "Alta",
      justificacion: "Verificar termodescongelador (35-37°C x 30s) y vigencia del lote de semen utilizado."
    });

    recomendaciones.push("Revisar curvas de fertilidad del toro/pajilla y verificar técnica del operador de inseminación.");
    recomendaciones.push("Si la evaluación reproductiva resulta anatómica y microbiológicamente normal, considerar inseminación con apoyo de GnRH en el servicio para sincronizar la ovulación.");
  }

  // 4. Servicio sin Confirmación > 35 días (Regla 4)
  if (calc.diasServicio !== null && calc.diasServicio > VET_CONFIG.UMBRAL_DIAS_DIAGNOSTICO_PENDIENTE && animal.estadoReproductivo !== "Gestante confirmada") {
    if (!interpretacion.includes("ultrasonografía")) {
      interpretacion += `El último servicio registrado ocurrió hace ${calc.diasServicio} días. Se encuentra dentro de la ventana óptima para el diagnóstico de gestación mediante ultrasonografía transrectal con transductor lineal de 5.0 a 7.5 MHz. `;
    }

    diferenciales.push({
      sospecha: "Gestación Positiva No Diagnosticada",
      explicacion: "La hembra concibió pero aún no cuenta con registro oficial de preñez."
    });
    diferenciales.push({
      sospecha: "Retorno a Celo No Detectado (Vaca Vacía)",
      explicacion: "No hubo concepción pero el estro subsiguiente pasó inadvertido en potrero."
    });

    pruebas.push({
      nombre: "Diagnóstico Gestacional por Ecografía Transrectal",
      prioridad: "Inmediata",
      justificacion: "Confirmar presencia de vesícula embrionaria, botón embrionario y latido cardíaco fetal."
    });

    recomendaciones.push("Programar paso por manga para ecografía. Si resulta gestante, actualizar el registro; si está vacía, reincorporar de inmediato al programa reproductivo.");
  }

  // Si no activó reglas rojas ni amarillas críticas pero tiene observaciones
  if (diferenciales.length === 0) {
    interpretacion = "El animal se encuentra en parámetros zootécnicos regulares o gestación confirmada. Se recomienda monitoreo de rutina de condición corporal y seguimiento al parto estimado.";
    diferenciales.push({
      sospecha: "Estado Fisiológico Estable",
      explicacion: "No se evidencian disfunciones reproductivas agudas en los registros disponibles."
    });
    pruebas.push({
      nombre: "Examen Clínico Preventivo Periódico",
      prioridad: "Rutina",
      justificacion: "Control zootécnico estándar de acuerdo con el calendario sanitario del hato."
    });
    recomendaciones.push("Mantener nutrición balanceada y verificar fecha probable de parto si está gestante.");
  }

  return {
    arete: animal.arete,
    raza: animal.raza,
    edad: animal.edad,
    cc: cc.toFixed(2),
    dpp: calc.dpp !== null ? `${calc.dpp} días` : "N/A",
    servicios: servicios,
    estado: animal.estadoReproductivo,
    celo: animal.celoPosparto === "Si" ? "Sí observado" : "No registrado / Negativo",
    alertaNivel: alerta.nivel,
    alertaBadgeClass: alerta.badgeClass,
    hallazgos,
    interpretacion,
    diferenciales,
    pruebas,
    recomendaciones
  };
}

// =============================================================================
// 7. CÁLCULO DEL BALANCE DE MATERIA SECA DEL HATO (MÓDULO B)
// =============================================================================
function calcularBalanceMateriaSeca() {
  const numAnimales = hatoList.length;
  const consumoIndividual = parseFloat(document.getElementById("cfg-dry-matter-intake").value) || 10.5;
  const disponibilidadDiaria = parseFloat(document.getElementById("cfg-dry-matter-available").value) || 0;

  const requerimientoTotal = numAnimales * consumoIndividual;
  const balance = disponibilidadDiaria - requerimientoTotal;
  const porcentajeCobertura = requerimientoTotal > 0 ? (disponibilidadDiaria / requerimientoTotal) * 100 : 100;

  let interpretacionTexto = "";
  if (requerimientoTotal === 0) {
    interpretacionTexto = "Sin animales registrados para cálculo de carga.";
  } else if (balance < 0) {
    interpretacionTexto = `Déficit nutricional de ${Math.abs(balance).toFixed(1)} kg MS/día (${porcentajeCobertura.toFixed(1)}% cobertura). Riesgo inminente de baja en CC.`;
  } else if (balance > 0) {
    interpretacionTexto = `Excedente teórico de ${balance.toFixed(1)} kg MS/día (${porcentajeCobertura.toFixed(1)}% cobertura). Capacidad de forraje suficiente.`;
  } else {
    interpretacionTexto = "Disponibilidad equivalente al requerimiento justo del hato (100% de cobertura).";
  }

  // Actualizar UI en vivo
  const reqEl = document.getElementById("nutri-req");
  const balEl = document.getElementById("nutri-bal");
  const covEl = document.getElementById("nutri-cov");

  if (reqEl) reqEl.textContent = requerimientoTotal.toFixed(1);
  if (balEl) {
    balEl.textContent = (balance > 0 ? "+" : "") + balance.toFixed(1);
    balEl.className = balance < 0 ? "text-red" : "text-green";
  }
  if (covEl) covEl.textContent = `${porcentajeCobertura.toFixed(1)}%`;

  return {
    numAnimales,
    consumoIndividualKgMS: consumoIndividual,
    disponibilidadDiariaKgMS: disponibilidadDiaria,
    requerimientoTotalKgMS: requerimientoTotal,
    balanceKgMS: balance,
    porcentajeCobertura: porcentajeCobertura,
    interpretacion: interpretacionTexto
  };
}

// =============================================================================
// 8. RENDERIZADO DE TABLA Y MONITOR DE EFICIENCIA
// =============================================================================
function renderTable() {
  const tbody = document.getElementById("tbody-animals");
  if (!tbody) return;

  const filtroSearch = (document.getElementById("filter-search").value || "").toLowerCase().trim();
  const filtroEstado = document.getElementById("filter-estado").value;
  const filtroAlerta = document.getElementById("filter-alerta").value;

  // Filtrado
  const filtered = hatoList.filter((animal, index) => {
    const alerta = evaluarAlertasAnimal(animal);
    
    // Búsqueda por arete o raza
    const matchSearch = animal.arete.toLowerCase().includes(filtroSearch) || 
                        animal.raza.toLowerCase().includes(filtroSearch);
    
    // Filtro por estado
    const matchEstado = filtroEstado === "todos" || animal.estadoReproductivo === filtroEstado;
    
    // Filtro por alerta
    const matchAlerta = filtroAlerta === "todas" || alerta.nivel === filtroAlerta;

    return matchSearch && matchEstado && matchAlerta;
  });

  // Actualizar estadísticas globales
  actualizarEstadisticas();
  calcularBalanceMateriaSeca();

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="11" class="text-center empty-state">
          ${hatoList.length === 0 
            ? 'No hay animales registrados. Haga clic en <strong>"Cargar Datos de Prueba"</strong> o registre uno nuevo.' 
            : 'No se encontraron animales que coincidan con los filtros aplicados.'}
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map((animal) => {
    const realIndex = hatoList.findIndex(a => a.arete === animal.arete);
    const calc = calcularIndicadoresFisiologicos(animal);
    const alerta = evaluarAlertasAnimal(animal);
    const isSelected = realIndex === selectedAnimalIndex ? "row-selected" : "";

    const fppText = calc.fppEstimada ? formatDate(calc.fppEstimada) : '<span class="text-muted">No aplica</span>';
    const dppText = calc.dpp !== null ? `${calc.dpp} d` : "-";
    const fechaServText = animal.fechaServicio ? `${animal.fechaServicio} (${calc.diasServicio}d)` : "-";

    return `
      <tr class="${alerta.rowClass} ${isSelected}" onclick="seleccionarAnimal(${realIndex})">
        <td><span class="badge ${alerta.badgeClass}">${alerta.nivel}</span></td>
        <td><strong>${escapeHtml(animal.arete)}</strong></td>
        <td>${escapeHtml(animal.raza)} <br><small class="text-muted">${animal.edad} años</small></td>
        <td><strong>${parseFloat(animal.condicionCorporal).toFixed(2)}</strong></td>
        <td>${dppText}</td>
        <td>${animal.numeroServicios}</td>
        <td><span class="badge badge-outline">${escapeHtml(animal.estadoReproductivo)}</span></td>
        <td><small>${fechaServText}</small></td>
        <td><small>${fppText}</small></td>
        <td><small title="${escapeHtml(alerta.motivos.join(' | '))}"><strong>${escapeHtml(alerta.motivoPrincipal)}</strong></small></td>
        <td>
          <div class="action-btns" onclick="event.stopPropagation();">
            <button class="btn-table-action btn-analyze" onclick="seleccionarAnimal(${realIndex})" title="Analizar en Asistente">
              🩺 Analizar
            </button>
            <button class="btn-table-action" onclick="editarAnimal(${realIndex})" title="Editar datos">
              ✏️
            </button>
            <button class="btn-table-action btn-table-danger" onclick="eliminarAnimal(${realIndex})" title="Eliminar animal">
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function actualizarEstadisticas() {
  let red = 0, yellow = 0, green = 0;
  
  hatoList.forEach(animal => {
    const alerta = evaluarAlertasAnimal(animal);
    if (alerta.nivel === "ROJA") red++;
    else if (alerta.nivel === "AMARILLA") yellow++;
    else green++;
  });

  const totalEl = document.getElementById("stat-total");
  const redEl = document.getElementById("stat-red");
  const yellowEl = document.getElementById("stat-yellow");
  const greenEl = document.getElementById("stat-green");

  if (totalEl) totalEl.textContent = hatoList.length;
  if (redEl) redEl.textContent = red;
  if (yellowEl) yellowEl.textContent = yellow;
  if (greenEl) greenEl.textContent = green;
}

// =============================================================================
// 9. GESTIÓN DEL ASISTENTE CLÍNICO EN LA INTERFAZ
// =============================================================================
function seleccionarAnimal(index) {
  if (index < 0 || index >= hatoList.length) return;
  selectedAnimalIndex = index;
  renderTable();

  const animal = hatoList[index];
  const analisis = generarAnalisisClinico(animal);

  // Mostrar contenedor y ocultar placeholder
  const placeholder = document.getElementById("assistant-placeholder");
  const content = document.getElementById("assistant-content");
  if (placeholder) placeholder.style.display = "none";
  if (content) content.style.display = "block";

  // Desplazar suavemente a la herramienta 3
  document.getElementById("tool-assistant").scrollIntoView({ behavior: "smooth", block: "start" });

  // Inyectar datos del paciente
  document.getElementById("asst-arete").textContent = analisis.arete;
  document.getElementById("asst-raza").textContent = `${analisis.raza} - ${analisis.edad} años`;
  
  const badgeAlerta = document.getElementById("asst-badge-alerta");
  badgeAlerta.className = `badge ${analisis.alertaBadgeClass}`;
  badgeAlerta.textContent = `ALERTA ${analisis.alertaNivel}`;

  document.getElementById("asst-estado").textContent = analisis.estado;
  document.getElementById("asst-cc").textContent = analisis.cc;
  document.getElementById("asst-dpp").textContent = analisis.dpp;
  document.getElementById("asst-servicios").textContent = analisis.servicios;
  document.getElementById("asst-celo").textContent = analisis.celo;

  // Hallazgos
  const hallazgosContainer = document.getElementById("asst-hallazgos");
  hallazgosContainer.innerHTML = analisis.hallazgos.map(h => `
    <div class="finding-item ${analisis.alertaNivel === 'AMARILLA' ? 'yellow' : ''}">
      ⚠️ <strong>Hallazgo Zootécnico:</strong> ${escapeHtml(h)}
    </div>
  `).join("");

  // Interpretación fisiológica
  document.getElementById("asst-interpretacion").innerHTML = `
    <p>${escapeHtml(analisis.interpretacion)}</p>
  `;

  // Diferenciales
  const diffList = document.getElementById("asst-diferenciales");
  diffList.innerHTML = analisis.diferenciales.map(d => `
    <li class="diff-item">
      <span class="diff-bullet">▶</span>
      <div>
        <strong>${escapeHtml(d.sospecha)}:</strong> 
        <span>${escapeHtml(d.explicacion)}</span>
      </div>
    </li>
  `).join("");

  // Pruebas complementarias
  const pruebasTbody = document.getElementById("asst-pruebas-tbody");
  pruebasTbody.innerHTML = analisis.pruebas.map(p => {
    let pClass = "badge-info";
    if (p.prioridad === "Crítica" || p.prioridad === "Inmediata") pClass = "badge-danger";
    else if (p.prioridad === "Alta") pClass = "badge-warning";
    
    return `
      <tr>
        <td><strong>${escapeHtml(p.nombre)}</strong></td>
        <td><span class="badge ${pClass}">${p.prioridad}</span></td>
        <td>${escapeHtml(p.justificacion)}</td>
      </tr>
    `;
  }).join("");

  // Recomendaciones
  const recsBox = document.getElementById("asst-recomendaciones");
  recsBox.innerHTML = `
    <ul style="padding-left: 1.25rem;">
      ${analisis.recomendaciones.map(r => `<li>${escapeHtml(r)}</li>`).join("")}
    </ul>
  `;
}

function cerrarAsistente() {
  selectedAnimalIndex = -1;
  const placeholder = document.getElementById("assistant-placeholder");
  const content = document.getElementById("assistant-content");
  if (placeholder) placeholder.style.display = "block";
  if (content) content.style.display = "none";
  renderTable();
}

// =============================================================================
// 10. FORMULARIO DE REGISTRO / EDICIÓN Y VALIDACIONES
// =============================================================================
function setupFormListeners() {
  const form = document.getElementById("animal-form");
  const ccInput = document.getElementById("field-cc");
  const ccIndicator = document.getElementById("cc-indicator");
  const fechaPartoInput = document.getElementById("field-fecha-parto");
  const fechaServicioInput = document.getElementById("field-fecha-servicio");

  // Indicador de CC en vivo
  ccInput.addEventListener("input", () => {
    const val = parseFloat(ccInput.value) || 0;
    if (val < VET_CONFIG.UMBRAL_CC_CRITICA) {
      ccIndicator.className = "badge badge-danger";
      ccIndicator.textContent = `${val.toFixed(2)} (Crítica / Alerta Roja)`;
    } else if (val < 3.0) {
      ccIndicator.className = "badge badge-warning";
      ccIndicator.textContent = `${val.toFixed(2)} (Sub-óptima)`;
    } else if (val <= 3.75) {
      ccIndicator.className = "badge badge-normal";
      ccIndicator.textContent = `${val.toFixed(2)} (Óptima para Cría)`;
    } else {
      ccIndicator.className = "badge badge-warning";
      ccIndicator.textContent = `${val.toFixed(2)} (Exceso / Riesgo Distocia)`;
    }
  });

  // Actualización de cálculos fisiológicos preliminares en el formulario
  function updatePreviewCalcs() {
    const fParto = parseDate(fechaPartoInput.value);
    const fServicio = parseDate(fechaServicioInput.value);
    const now = new Date();

    const dppEl = document.getElementById("calc-dpp");
    const pveEl = document.getElementById("calc-pve");
    const dServEl = document.getElementById("calc-dias-servicio");
    const ventEcoEl = document.getElementById("calc-ventana-eco");
    const fppEl = document.getElementById("calc-fpp");

    if (fParto) {
      const dpp = diffDays(fParto, now);
      dppEl.textContent = `${dpp} días`;
      const finPve = addDays(fParto, VET_CONFIG.PERIODO_VOLUNTARIO_ESPERA);
      pveEl.textContent = formatDate(finPve);
    } else {
      dppEl.textContent = "N/A";
      pveEl.textContent = "N/A";
    }

    if (fServicio) {
      const dServ = diffDays(fServicio, now);
      dServEl.textContent = `${dServ} días`;
      
      const vIni = addDays(fServicio, VET_CONFIG.VENTANA_ECOGRAFIA_MIN);
      const vFin = addDays(fServicio, VET_CONFIG.VENTANA_ECOGRAFIA_MAX);
      ventEcoEl.textContent = `${formatDate(vIni)} a ${formatDate(vFin)}`;

      const fpp = addDays(fServicio, VET_CONFIG.DIAS_GESTACION_BOVINA);
      fppEl.textContent = `${formatDate(fpp)} (283d)`;
    } else {
      dServEl.textContent = "N/A";
      ventEcoEl.textContent = "N/A";
      fppEl.textContent = "N/A (Sin servicio)";
    }
  }

  fechaPartoInput.addEventListener("change", updatePreviewCalcs);
  fechaServicioInput.addEventListener("change", updatePreviewCalcs);

  // Envío del Formulario
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    guardarAnimalDesdeForm();
  });

  // Botón Cancelar Edición
  document.getElementById("btn-cancel-edit").addEventListener("click", resetForm);

  // Toggle Ocultar/Mostrar Formulario
  document.getElementById("btn-toggle-form").addEventListener("click", () => {
    form.style.display = form.style.display === "none" ? "block" : "none";
  });
}

function guardarAnimalDesdeForm() {
  const editIndex = parseInt(document.getElementById("form-edit-index").value, 10);
  const arete = document.getElementById("field-arete").value.trim().toUpperCase();
  const raza = document.getElementById("field-raza").value.trim();
  const edad = parseFloat(document.getElementById("field-edad").value);
  const cc = parseFloat(document.getElementById("field-cc").value);
  const fechaParto = document.getElementById("field-fecha-parto").value;
  const fechaServicio = document.getElementById("field-fecha-servicio").value;
  const servicios = parseInt(document.getElementById("field-servicios").value, 10) || 0;
  const estado = document.getElementById("field-estado").value;
  const fechaGestacion = document.getElementById("field-fecha-gestacion").value;
  const celoPosparto = document.getElementById("field-celo-posparto").value;
  const obs = document.getElementById("field-observaciones").value.trim();

  // VALIDACIONES OBLIGATORIAS
  if (!arete) {
    alert("Error: El arete de identificación es obligatorio.");
    return;
  }

  // Prevenir aretes duplicados (excepto si estamos editando el mismo registro)
  const existeDuplicado = hatoList.some((a, idx) => a.arete.toUpperCase() === arete && idx !== editIndex);
  if (existeDuplicado) {
    alert(`Error: Ya existe un animal registrado con el arete '${arete}'. No se permiten identificaciones duplicadas.`);
    return;
  }

  if (isNaN(cc) || cc < 1.0 || cc > 5.0) {
    alert("Error: La Condición Corporal debe estar dentro de la escala zootécnica de 1.0 a 5.0.");
    return;
  }

  // Restricción de fechas futuras en eventos ocurridos
  const now = new Date();
  const todayStr = formatDate(now);

  if (fechaParto && fechaParto > todayStr) {
    alert("Error: La fecha del último parto no puede ser una fecha futura.");
    return;
  }
  if (fechaServicio && fechaServicio > todayStr) {
    alert("Error: La fecha del último servicio no puede ser una fecha futura.");
    return;
  }
  if (fechaGestacion && fechaGestacion > todayStr) {
    alert("Error: La fecha de diagnóstico de gestación no puede ser una fecha futura.");
    return;
  }

  // Coherencia biológica entre parto y servicio
  if (fechaParto && fechaServicio && fechaServicio < fechaParto) {
    alert("Error biológico: La fecha de inseminación/servicio no puede ser anterior a la fecha del último parto.");
    return;
  }

  const animalData = {
    arete,
    raza: raza || "No especificada",
    edad: !isNaN(edad) ? edad : 4.0,
    condicionCorporal: cc,
    fechaParto,
    fechaServicio,
    numeroServicios: servicios >= 0 ? servicios : 0,
    estadoReproductivo: estado,
    fechaDiagnosticoGestacion: fechaGestacion,
    celoPosparto,
    observaciones: obs,
    isDemo: false
  };

  if (editIndex >= 0 && editIndex < hatoList.length) {
    // Modo Edición
    hatoList[editIndex] = animalData;
    selectedAnimalIndex = editIndex;
    alert(`Registro del animal '${arete}' actualizado correctamente.`);
  } else {
    // Modo Nuevo Registro
    hatoList.push(animalData);
    selectedAnimalIndex = hatoList.length - 1;
    alert(`Animal '${arete}' registrado exitosamente en el hato.`);
  }

  saveToStorage();
  resetForm();
  renderTable();
  seleccionarAnimal(selectedAnimalIndex);
}

function editarAnimal(index) {
  if (index < 0 || index >= hatoList.length) return;
  const a = hatoList[index];

  document.getElementById("form-edit-index").value = index;
  document.getElementById("field-arete").value = a.arete;
  document.getElementById("field-raza").value = a.raza;
  document.getElementById("field-edad").value = a.edad;
  document.getElementById("field-cc").value = a.condicionCorporal;
  document.getElementById("field-fecha-parto").value = a.fechaParto || "";
  document.getElementById("field-fecha-servicio").value = a.fechaServicio || "";
  document.getElementById("field-servicios").value = a.numeroServicios || 0;
  document.getElementById("field-estado").value = a.estadoReproductivo;
  document.getElementById("field-fecha-gestacion").value = a.fechaDiagnosticoGestacion || "";
  document.getElementById("field-celo-posparto").value = a.celoPosparto || "No";
  document.getElementById("field-observaciones").value = a.observaciones || "";

  document.getElementById("btn-save-text").textContent = "Guardar Cambios";
  document.getElementById("btn-cancel-edit").style.display = "inline-flex";

  // Desplegar formulario si estaba oculto
  document.getElementById("animal-form").style.display = "block";
  document.getElementById("tool-registration").scrollIntoView({ behavior: "smooth" });

  // Disparar evento para actualizar cálculos
  document.getElementById("field-cc").dispatchEvent(new Event("input"));
  document.getElementById("field-fecha-parto").dispatchEvent(new Event("change"));
}

function eliminarAnimal(index) {
  if (index < 0 || index >= hatoList.length) return;
  const arete = hatoList[index].arete;
  if (confirm(`¿Está seguro de eliminar el registro del animal '${arete}' del hato?`)) {
    hatoList.splice(index, 1);
    if (selectedAnimalIndex === index) {
      cerrarAsistente();
    } else if (selectedAnimalIndex > index) {
      selectedAnimalIndex--;
    }
    saveToStorage();
    renderTable();
  }
}

function resetForm() {
  document.getElementById("animal-form").reset();
  document.getElementById("form-edit-index").value = "-1";
  document.getElementById("btn-save-text").textContent = "Guardar Animal";
  document.getElementById("btn-cancel-edit").style.display = "none";
  document.getElementById("field-cc").dispatchEvent(new Event("input"));
  document.getElementById("field-fecha-parto").dispatchEvent(new Event("change"));
}

// =============================================================================
// 11. PERSISTENCIA EN LOCALSTORAGE Y EXPORTACIÓN/IMPORTACIÓN
// =============================================================================
function saveToStorage() {
  try {
    localStorage.setItem(VET_CONFIG.STORAGE_KEY_ANIMALS, JSON.stringify(hatoList));
  } catch (e) {
    console.error("Error al guardar en localStorage:", e);
  }
}

function loadFromStorage() {
  try {
    const data = localStorage.getItem(VET_CONFIG.STORAGE_KEY_ANIMALS);
    if (data) {
      hatoList = JSON.parse(data);
    }
  } catch (e) {
    console.error("Error al cargar de localStorage:", e);
    hatoList = [];
  }
}

/**
 * Exporta el archivo datos_hato.json cumpliendo con la estructura exacta exigida por el Agente Python
 */
function exportarDatosParaPython() {
  if (hatoList.length === 0) {
    alert("Atención: No hay animales registrados para exportar. Cargue los datos de prueba o agregue animales primero.");
    return;
  }

  const balanceNutricional = calcularBalanceMateriaSeca();

  const exportPayload = {
    sistema: "VetRepro Beef AI",
    version: "1.0.0",
    fechaGeneracion: new Date().toISOString(),
    totalAnimales: hatoList.length,
    parametrosMateriaSeca: balanceNutricional,
    animales: hatoList.map(a => {
      const calc = calcularIndicadoresFisiologicos(a);
      const alerta = evaluarAlertasAnimal(a);
      return {
        arete: a.arete,
        raza: a.raza,
        edad: a.edad,
        condicionCorporal: a.condicionCorporal,
        fechaParto: a.fechaParto || null,
        fechaServicio: a.fechaServicio || null,
        numeroServicios: a.numeroServicios,
        estadoReproductivo: a.estadoReproductivo,
        fechaDiagnosticoGestacion: a.fechaDiagnosticoGestacion || null,
        celoPosparto: a.celoPosparto,
        observaciones: a.observaciones || "",
        isDemo: !!a.isDemo,
        indicadoresFisiologicosCalculados: {
          diasPosparto: calc.dpp,
          finPVE: calc.finPVE ? formatDate(calc.finPVE) : null,
          diasDesdeServicio: calc.diasServicio,
          fechaProbableParto: calc.fppEstimada ? formatDate(calc.fppEstimada) : null
        },
        alertaPrevia: alerta.nivel
      };
    })
  };

  const jsonStr = JSON.stringify(exportPayload, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  
  const downloadLink = document.createElement("a");
  downloadLink.href = url;
  downloadLink.download = "datos_hato.json";
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  URL.revokeObjectURL(url);

  alert("✅ Archivo 'datos_hato.json' generado y descargado exitosamente.\n\nPaso siguiente:\nEjecute en su terminal:\npython agente.py datos_hato.json");
}

/**
 * Carga el archivo resultado_agente.html generado por Python y lo muestra en el iframe
 */
function cargarResultadoDelAgente(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const htmlContent = e.target.result;
    const reportSection = document.getElementById("tool-agent-report");
    const iframe = document.getElementById("agent-report-frame");
    const timestampEl = document.getElementById("report-timestamp");

    reportSection.style.display = "block";
    iframe.srcdoc = htmlContent;
    if (timestampEl) timestampEl.textContent = `Informe: ${file.name} (${new Date().toLocaleTimeString()})`;

    reportSection.scrollIntoView({ behavior: "smooth" });
  };
  reader.readAsText(file);
}

// =============================================================================
// 12. UTILIDADES Y LISTENERS DE INICIALIZACIÓN
// =============================================================================
function escapeHtml(text) {
  if (text === null || text === undefined) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

document.addEventListener("DOMContentLoaded", () => {
  // 1. Cargar datos persistidos
  loadFromStorage();

  // Si no hay animales en storage, precargar los 6 casos de demostración para facilidad inmediata
  if (hatoList.length === 0) {
    hatoList = getDemoAnimals();
    saveToStorage();
  }

  // 2. Configurar listeners de formularios y controles
  setupFormListeners();

  // Botón Datos de Prueba
  document.getElementById("btn-load-demo").addEventListener("click", () => {
    if (confirm("¿Desea recargar los 6 casos zootécnicos de prueba oficiales? (Esto reemplazará los datos actuales por los casos demostrativos).")) {
      hatoList = getDemoAnimals();
      selectedAnimalIndex = -1;
      saveToStorage();
      renderTable();
      cerrarAsistente();
      alert("✅ Casos de prueba cargados exitosamente.");
    }
  });

  // Botón Vaciar Hato
  document.getElementById("btn-clear-data").addEventListener("click", () => {
    if (confirm("¿Está seguro de vaciar todos los registros del hato? Esta acción no se puede deshacer.")) {
      hatoList = [];
      selectedAnimalIndex = -1;
      saveToStorage();
      renderTable();
      cerrarAsistente();
    }
  });

  // Botón Exportar JSON para Python
  document.getElementById("btn-export-json").addEventListener("click", exportarDatosParaPython);

  // Input de Carga de Reporte HTML de Python
  document.getElementById("input-report-file").addEventListener("change", cargarResultadoDelAgente);

  // Cerrar asistente
  document.getElementById("btn-close-assistant").addEventListener("click", cerrarAsistente);

  // Cerrar reporte agente
  document.getElementById("btn-close-report").addEventListener("click", () => {
    document.getElementById("tool-agent-report").style.display = "none";
  });

  // Filtros dinámicos
  document.getElementById("filter-search").addEventListener("input", renderTable);
  document.getElementById("filter-estado").addEventListener("change", renderTable);
  document.getElementById("filter-alerta").addEventListener("change", renderTable);

  // Filtros por clic en tarjetas superiores
  document.getElementById("card-alert-red").addEventListener("click", () => {
    document.getElementById("filter-alerta").value = "ROJA";
    renderTable();
  });
  document.getElementById("card-alert-yellow").addEventListener("click", () => {
    document.getElementById("filter-alerta").value = "AMARILLA";
    renderTable();
  });
  document.getElementById("card-alert-green").addEventListener("click", () => {
    document.getElementById("filter-alerta").value = "VERDE";
    renderTable();
  });

  // Parámetros de materia seca en vivo
  document.getElementById("cfg-dry-matter-intake").addEventListener("input", calcularBalanceMateriaSeca);
  document.getElementById("cfg-dry-matter-available").addEventListener("input", calcularBalanceMateriaSeca);

  // 3. Render inicial
  renderTable();

  // Seleccionar automáticamente el primer animal de prueba con alerta roja si existe
  const firstRedIndex = hatoList.findIndex(a => evaluarAlertasAnimal(a).nivel === "ROJA");
  if (firstRedIndex !== -1) {
    seleccionarAnimal(firstRedIndex);
  }
});
