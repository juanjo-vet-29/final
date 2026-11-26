#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VetRepro Beef AI - Agente Inteligente Experto (agente.py)
=============================================================================
Sistema Experto de Gestión de Eficiencia y Salud Reproductiva en Ganado de Carne.
Componente central de Inteligencia Artificial Simbólica basada en Reglas de Inferencia.

Características arquitectónicas:
- Python 3 puro (sin frameworks externos, sin Flask/Django, sin APIs en la nube).
- Motor de inferencia explicable (Forward Chaining) con trazabilidad de reglas.
- Módulo A: Evaluación Reproductiva y Puntuación Heurística de Riesgo.
- Módulo B: Balance Nutricional de Materia Seca (MS).
- Módulo C: Motor de Inferencia Veterinaria y Generador del Informe 'resultado_agente.html'.

Uso:
    python agente.py datos_hato.json
"""

import sys
import os
import json
import html
from datetime import datetime, date

# =============================================================================
# CONSTANTES FISIOLÓGICAS Y UMBRALES DE REFERENCIA ZOOTÉCNICA
# =============================================================================
DURACION_GESTACION_REF = 283      # Días promedio de gestación en bovinos de carne
PERIODO_VOLUNTARIO_ESPERA = 60    # Días PVE estándar
UMBRAL_CC_CRITICA = 2.5           # Condición corporal mínima antes de compromiso metabólico
UMBRAL_DPP_ANESTRO = 90           # Límite superior para retorno a ciclicidad en ganado de carne
UMBRAL_REPETIDORA = 3             # Número de servicios para catalogar 'Repeat Breeder'
UMBRAL_DIAS_ECOGRAFIA = 35        # Días post-inseminación para considerar diagnóstico urgente


# =============================================================================
# REGLAS DEL SISTEMA EXPERTO (BASE DE CONOCIMIENTO DECLARATIVA)
# =============================================================================
REGLAS_SISTEMA_EXPERTO = [
    {
        "id": "REG-NUT-001",
        "nombre": "Condición Corporal Crítica (CC < 2.5)",
        "condicion": lambda animal, dpp, d_serv: float(animal.get("condicionCorporal", 3.0)) < UMBRAL_CC_CRITICA,
        "puntos_riesgo": 35,
        "nivel_riesgo": "ALTO",
        "hallazgo": "Condición corporal sub-óptima crítica (< 2.5 en escala 1-5).",
        "interpretacion": (
            "Evidencia de Balance Energético Negativo (BEN) prolongado o movilización severa de lípidos corporales. "
            "A nivel neuroendocrino, disminuye la secreción pulsátil de GnRH hipotalámica y LH hipofisiaria, "
            "inhibiendo la maduración folicular y la ovulación."
        ),
        "diferenciales": [
            "Anestro nutricional de tipo I/II por déficit calórico-proteico.",
            "Enfermedad consuntiva o parasitismo gastrointestinal/fasciolosis crónico.",
            "Trastorno metabólico secundario con cetosis subclínica o esteatosis hepática."
        ],
        "pruebas_sugeridas": [
            {"prueba": "Aforo y Calidad de Pastura", "prioridad": "Alta", "justificacion": "Determinar oferta real de materia seca y energía metabolizable."},
            {"prueba": "Perfil Metabólico (NEFA, BHB)", "prioridad": "Media", "justificacion": "Medir grado de lipólisis e indicador de déficit energético."},
            {"prueba": "Examen Coprológico Cuantitativo", "prioridad": "Media", "justificacion": "Descartar nematodosis gastrointestinal o trematodos."}
        ],
        "recomendacion": "Loteo prioritario para suplementación proteico-energética. Suspender sincronizaciones hormonales hasta alcanzar CC ≥ 2.75."
    },
    {
        "id": "REG-REP-002",
        "nombre": "Intervalo Posparto Prolongado (>90 DPP sin Celo)",
        "condicion": lambda animal, dpp, d_serv: (
            dpp is not None and dpp > UMBRAL_DPP_ANESTRO and 
            animal.get("celoPosparto", "No") == "No" and 
            animal.get("estadoReproductivo") not in ["Gestante confirmada", "Descartada"]
        ),
        "puntos_riesgo": 30,
        "nivel_riesgo": "ALTO",
        "hallazgo": "Retraso reproductivo severo (>90 días posparto sin celo manifestado o registrado).",
        "interpretacion": (
            "Superación crítica del periodo de espera. Fisiológicamente indica acinesia ovárica, "
            "hipofunción lútea o fallas en la detección del estro (anestro de manejo/celos silentes)."
        ),
        "diferenciales": [
            "Anestro posparto verdadero (ovarios lisos/estáticos).",
            "Celo silente o falla de detección de estros en pastoreo.",
            "Involución uterina anormal o endometritis subclínica persistente."
        ],
        "pruebas_sugeridas": [
            {"prueba": "Ultrasonografía Transrectal Ovárica", "prioridad": "Crítica", "justificacion": "Evaluar estructuras ováricas (cuerpo lúteo vs folículos atrésicos/quistes)."},
            {"prueba": "Examen Ginecológico Vaginoscópico", "prioridad": "Alta", "justificacion": "Evaluar secreciones cervicales y descartar piometra o endometritis."}
        ],
        "recomendacion": "Realizar evaluación ginecológica y ecográfica para prescribir protocolo de inducción/sincronización con dispositivos de progesterona (P4) y PGF2α."
    },
    {
        "id": "REG-REP-003",
        "nombre": "Síndrome de Vaca Repetidora (≥3 Servicios sin Preñez)",
        "condicion": lambda animal, dpp, d_serv: (
            int(animal.get("numeroServicios", 0)) >= UMBRAL_REPETIDORA and 
            animal.get("estadoReproductivo") != "Gestante confirmada"
        ),
        "puntos_riesgo": 25,
        "nivel_riesgo": "MEDIO",
        "hallazgo": "Vaca repetidora (3 o más servicios infructuosos acumulados).",
        "interpretacion": (
            "Falla recurrente en la fertilización o mortalidad embrionaria temprana/tardía antes de la fijación. "
            "Sugiere problemas de sincronía en el momento de la IA, calidad seminal, endometritis subclínica o infecciones abortivas."
        ),
        "diferenciales": [
            "Mortalidad embrionaria temprana (días 8-16) por déficit luteal de progesterona.",
            "Endometritis citológica o infección bacteriana del tracto reproductivo.",
            "Infecciones víricas o bacterianas del complejo reproductivo bovino (IBR, DVB, Leptospirosis).",
            "Mala manipulación de pajillas o mala colocación del semen en el cuerpo uterino."
        ],
        "pruebas_sugeridas": [
            {"prueba": "Serología para IBR, DVB, Leptospira y Neospora", "prioridad": "Alta", "justificacion": "Descartar títulos activos de patógenos causantes de pérdidas embrionarias."},
            {"prueba": "Citología Endometrial (Cytobrush)", "prioridad": "Media", "justificacion": "Detectar endometritis subclínica (>5% neutrófilos polimorfonucleares)."},
            {"prueba": "Auditoría de Inseminación Artificial", "prioridad": "Alta", "justificacion": "Revisar termo de descongelación, viabilidad espermática y técnica del inseminador."}
        ],
        "recomendacion": "Apartar para revisión clínica reproductiva especializada antes de un cuarto servicio. Usar análogo de GnRH en el momento de la IA si la anatomía es normal."
    },
    {
        "id": "REG-REP-004",
        "nombre": "Servicio Prolongado Pendiente de Diagnóstico (>35 días)",
        "condicion": lambda animal, dpp, d_serv: (
            d_serv is not None and d_serv > UMBRAL_DIAS_ECOGRAFIA and 
            animal.get("estadoReproductivo") == "Inseminada" and 
            not animal.get("fechaDiagnosticoGestacion")
        ),
        "puntos_riesgo": 15,
        "nivel_riesgo": "MEDIO",
        "hallazgo": "Inseminación/servicio realizado hace más de 35 días sin diagnóstico gestacional registrado.",
        "interpretacion": (
            "El animal se encuentra en la ventana óptima de confirmación de preñez por ultrasonografía transrectal (30-45 días). "
            "La falta de diagnóstico atrasa la toma de decisiones zootécnicas si la hembra está vacía."
        ),
        "diferenciales": [
            "Gestación activa confirmable por ecografía.",
            "Falla de concepción con retorno a celo silente o inadvertido en potrero."
        ],
        "pruebas_sugeridas": [
            {"prueba": "Ecografía Transrectal de Gestación", "prioridad": "Inmediata", "justificacion": "Visualizar vesícula embrionaria, botón embrionario y latido cardíaco fetal."}
        ],
        "recomendacion": "Agendar inmediatamente jornada de palpación/ecografía transrectal para actualizar estado reproductivo a Gestante o Vacía."
    },
    {
        "id": "REG-CLI-005",
        "nombre": "Alteraciones Clínicas Reproductivas Reportadas",
        "condicion": lambda animal, dpp, d_serv: any(
            t in (animal.get("observaciones") or "").lower() 
            for t in ["endometritis", "metritis", "quiste", "piometra", "aborto", "infeccion", "purulento"]
        ),
        "puntos_riesgo": 30,
        "nivel_riesgo": "ALTO",
        "hallazgo": "Signología clínica inflamatoria, patológica o infecciosa descrita en el historial.",
        "interpretacion": (
            "Proceso patológico activo o antecedente infeccioso en el tracto genital que inhabilita temporal o permanentemente "
            "la fertilidad de la hembra."
        ),
        "diferenciales": [
            "Metritis/Endometritis purulenta puerperal.",
            "Quiste folicular o quiste luteal anovulatorio.",
            "Secuelas de aborto infeccioso."
        ],
        "pruebas_sugeridas": [
            {"prueba": "Vaginoscopia y Palpación Fina", "prioridad": "Crítica", "justificacion": "Verificar tamaño, grosor y contenido intraluminal de los cuernos uterinos."},
            {"prueba": "Cultivo y Antibiograma de Secreción Uterina", "prioridad": "Alta", "justificacion": "Aislar bacterias patógenas (Trueperella pyogenes, E. coli) para terapia dirigida."}
        ],
        "recomendacion": "Tratamiento médico veterinario oportuno con PGF2α y/o terapia intrauterina/sistémica antes de cualquier intento de servicio."
    }
]


# =============================================================================
# FUNCIONES AUXILIARES DE FECHAS
# =============================================================================
def parse_date(date_str):
    """Parsea una cadena YYYY-MM-DD a objeto date, o None si es inválida."""
    if not date_str:
        return None
    try:
        return datetime.strptime(date_str, "%Y-%m-%d").date()
    except (ValueError, TypeError):
        return None

def days_between(past_date, reference_date=None):
    """Calcula días transcurridos desde past_date hasta reference_date."""
    if not past_date:
        return None
    if reference_date is None:
        reference_date = date.today()
    return (reference_date - past_date).days


# =============================================================================
# MÓDULO B: BALANCE DE MATERIA SECA DEL HATO
# =============================================================================
def calcular_balance_materia_seca(total_animales, params_nutricionales=None):
    """
    Calcula el balance de forraje del hato a partir de parámetros zootécnicos.
    
    Fórmulas:
      - Requerimiento total = Total Animales * Consumo individual (kg MS/vaca/día)
      - Balance = MS disponible neta - Requerimiento total
      - Porcentaje cobertura = (MS disponible / Requerimiento total) * 100
    """
    if params_nutricionales is None:
        params_nutricionales = {}

    consumo_ind = float(params_nutricionales.get("consumoIndividualKgMS", 10.5))
    ms_disponible = float(params_nutricionales.get("disponibilidadDiariaKgMS", 70.0))

    req_total = total_animales * consumo_ind
    balance = ms_disponible - req_total
    cobertura = (ms_disponible / req_total * 100) if req_total > 0 else 100.0

    if req_total == 0:
        interpretacion = "Sin animales en el censo para estimación de carga forrajera."
        estado = "NEUTRO"
    elif balance < 0:
        interpretacion = (
            f"Déficit estimado de {abs(balance):.1f} kg MS/día ({cobertura:.1f}% de cobertura). "
            "Riesgo inminente de degradación en la Condición Corporal promedio y caída de fertilidad."
        )
        estado = "DEFICIT"
    elif balance > 0:
        interpretacion = (
            f"Excedente teórico de {balance:.1f} kg MS/día ({cobertura:.1f}% de cobertura). "
            "Disponibilidad forrajera suficiente para el mantenimiento y ciclicidad del lote."
        )
        estado = "SUPERAVIT"
    else:
        interpretacion = "Equilibrio estricto entre oferta y demanda diaria de materia seca (100% de cobertura)."
        estado = "EQUILIBRIO"

    return {
        "total_animales": total_animales,
        "consumo_individual_kg_ms": consumo_ind,
        "disponibilidad_diaria_kg_ms": ms_disponible,
        "requerimiento_total_kg_ms": req_total,
        "balance_kg_ms": balance,
        "porcentaje_cobertura": cobertura,
        "estado": estado,
        "interpretacion": interpretacion
    }


# =============================================================================
# MÓDULOS A Y C: MOTOR DE INFERENCIA EXPERTA POR ANIMAL
# =============================================================================
def analizar_animal(animal, ref_date=None):
    """
    Aplica el motor de inferencia zootécnica sobre un registro individual bovino.
    Retorna puntuación heurística de riesgo, reglas activadas, diagnósticos diferenciales y pruebas.
    """
    if ref_date is None:
        ref_date = date.today()

    f_parto = parse_date(animal.get("fechaParto"))
    f_servicio = parse_date(animal.get("fechaServicio"))
    f_gestacion = parse_date(animal.get("fechaDiagnosticoGestacion"))

    dpp = days_between(f_parto, ref_date)
    d_serv = days_between(f_servicio, ref_date)

    # Evaluación de reglas de inferencia
    reglas_disparadas = []
    puntos_riesgo_total = 0
    diferenciales_acumulados = []
    pruebas_acumuladas = []
    recomendaciones_acumuladas = []

    for regla in REGLAS_SISTEMA_EXPERTO:
        try:
            if regla["condicion"](animal, dpp, d_serv):
                reglas_disparadas.append(regla)
                puntos_riesgo_total += regla["puntos_riesgo"]
                diferenciales_acumulados.extend(regla["diferenciales"])
                pruebas_acumuladas.extend(regla["pruebas_sugeridas"])
                recomendaciones_acumuladas.append(regla["recomendacion"])
        except Exception as e:
            # Tolerancia a campos incompletos
            continue

    # Clasificación de Nivel de Riesgo Global Heurístico
    # Puntuación máxima acotada en 100
    score_final = min(100, puntos_riesgo_total)

    if score_final >= 30:
        categoria_riesgo = "ALTO (Alerta Roja)"
        color_hex = "#dc2626"
        badge_class = "badge-danger"
    elif score_final >= 15:
        categoria_riesgo = "MEDIO (Alerta Amarilla)"
        color_hex = "#d97706"
        badge_class = "badge-warning"
    else:
        categoria_riesgo = "BAJO (Estado Normal)"
        color_hex = "#16a34a"
        badge_class = "badge-normal"

    # Si está confirmada gestante y no hay patología clínica severa, se reajusta
    if animal.get("estadoReproductivo") == "Gestante confirmada" and score_final < 30:
        score_final = 0
        categoria_riesgo = "BAJO (Gestante Confirmada)"
        color_hex = "#16a34a"
        badge_class = "badge-normal"
        if not recomendaciones_acumuladas:
            recomendaciones_acumuladas.append("Monitoreo nutricional del tercio final de gestación y preparación para el parto.")

    # Deduplicar pruebas sugeridas
    pruebas_unicas = {}
    for p in pruebas_acumuladas:
        nombre = p["prueba"]
        if nombre not in pruebas_unicas:
            pruebas_unicas[nombre] = p

    # FPP estimada
    fpp_estimada = None
    if f_servicio:
        from datetime import timedelta
        fpp_estimada = f_servicio + timedelta(days=DURACION_GESTACION_REF)

    return {
        "arete": animal.get("arete", "S/I"),
        "raza": animal.get("raza", "No registrada"),
        "edad": animal.get("edad", 0),
        "condicion_corporal": float(animal.get("condicionCorporal", 3.0)),
        "estado_reproductivo": animal.get("estadoReproductivo", "Desconocido"),
        "servicios": int(animal.get("numeroServicios", 0)),
        "dpp": dpp,
        "dias_desde_servicio": d_serv,
        "fpp_estimada": fpp_estimada.strftime("%Y-%m-%d") if fpp_estimada else "No aplica",
        "score_riesgo": score_final,
        "categoria_riesgo": categoria_riesgo,
        "color_hex": color_hex,
        "badge_class": badge_class,
        "reglas_activadas": [
            {
                "id": r["id"],
                "nombre": r["nombre"],
                "hallazgo": r["hallazgo"],
                "interpretacion": r["interpretacion"],
                "puntos": r["puntos_riesgo"]
            }
            for r in reglas_disparadas
        ],
        "diagnosticos_diferenciales": list(dict.fromkeys(diferenciales_acumulados)),
        "pruebas_sugeridas": list(pruebas_unicas.values()),
        "recomendaciones": list(dict.fromkeys(recomendaciones_acumuladas)),
        "observaciones": animal.get("observaciones", "")
    }


# =============================================================================
# GENERADOR DEL INFORME TÉCNICO HTML (resultado_agente.html)
# =============================================================================
def generar_reporte_html(analisis_hato, balance_nutri, fecha_analisis, output_path="resultado_agente.html"):
    """
    Construye un documento HTML profesional, autónomo y estilizado con las cinco secciones obligatorias:
    Sección 1: Resumen General
    Sección 2: Análisis Reproductivo Individual
    Sección 3: Diagnóstico Diferencial Experto
    Sección 4: Balance Nutricional de Materia Seca
    Sección 5: Conclusiones y Recomendaciones de Manejo
    """
    total = len(analisis_hato)
    rojas = sum(1 for a in analisis_hato if "ALTO" in a["categoria_riesgo"])
    amarillas = sum(1 for a in analisis_hato if "MEDIO" in a["categoria_riesgo"])
    verdes = sum(1 for a in analisis_hato if "BAJO" in a["categoria_riesgo"])

    # Animales con mayor riesgo prioritario
    prioritarios = [a for a in analisis_hato if a["score_riesgo"] >= 25]
    prioritarios.sort(key=lambda x: x["score_riesgo"], reverse=True)

    html_content = f"""<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Informe de Inferencia del Agente Experto - VetRepro Beef AI</title>
  <style>
    :root {{
      --primary: #1b4d3e;
      --secondary: #2d7657;
      --bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --text-muted: #64748b;
      --red: #dc2626;
      --yellow: #d97706;
      --green: #16a34a;
    }}
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
      padding: 2rem 1.5rem;
    }}
    .report-container {{
      max-width: 1200px;
      margin: 0 auto;
      background: var(--surface);
      border-radius: 12px;
      border: 1px solid var(--border);
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.06);
      overflow: hidden;
    }}
    .header {{
      background: linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%);
      color: #ffffff;
      padding: 2rem;
    }}
    .header h1 {{ font-size: 1.7rem; font-weight: 700; margin-bottom: 0.35rem; }}
    .header p {{ font-size: 0.95rem; opacity: 0.9; }}
    .meta-bar {{
      margin-top: 1rem;
      display: flex;
      gap: 1.5rem;
      font-size: 0.85rem;
      background: rgba(255,255,255,0.12);
      padding: 0.5rem 1rem;
      border-radius: 6px;
      flex-wrap: wrap;
    }}
    .section {{
      padding: 1.75rem 2rem;
      border-bottom: 1px solid var(--border);
    }}
    .section-title {{
      font-size: 1.25rem;
      font-weight: 700;
      color: var(--primary);
      margin-bottom: 1rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }}
    .kpi-grid {{
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }}
    .kpi-card {{
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 1rem;
      text-align: center;
    }}
    .kpi-val {{ font-size: 1.8rem; font-weight: 700; display: block; }}
    .kpi-label {{ font-size: 0.8rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }}
    .text-red {{ color: var(--red); }}
    .text-yellow {{ color: var(--yellow); }}
    .text-green {{ color: var(--green); }}
    
    table {{
      width: 100%;
      border-collapse: collapse;
      font-size: 0.88rem;
      margin-top: 0.75rem;
    }}
    th, td {{
      padding: 0.65rem 0.85rem;
      text-align: left;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }}
    th {{ background: #f1f5f9; color: var(--text-muted); font-weight: 600; }}
    
    .badge {{
      display: inline-block;
      padding: 0.2rem 0.55rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 600;
      line-height: 1;
    }}
    .badge-danger {{ background: #fee2e2; color: #dc2626; }}
    .badge-warning {{ background: #fef3c7; color: #d97706; }}
    .badge-normal {{ background: #dcfce7; color: #16a34a; }}
    
    .rule-tag {{
      display: inline-block;
      background: #e2e8f0;
      color: #334155;
      font-size: 0.75rem;
      padding: 0.15rem 0.4rem;
      border-radius: 4px;
      margin-right: 0.25rem;
      margin-bottom: 0.25rem;
      font-weight: 500;
    }}
    .diff-box {{
      background: #fdf8f6;
      border-left: 3px solid #ea580c;
      padding: 0.85rem 1rem;
      border-radius: 0 6px 6px 0;
      margin-bottom: 0.75rem;
    }}
    .nutri-banner {{
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 8px;
      padding: 1.25rem;
      margin-top: 1rem;
    }}
    .nutri-banner.deficit {{
      background: #fef2f2;
      border-color: #fecaca;
    }}
    .alert-box {{
      background: #fff1f2;
      border: 1px solid #fecdd3;
      border-radius: 8px;
      padding: 1rem;
      margin-top: 1.5rem;
      font-size: 0.85rem;
      color: #9f1239;
    }}
  </style>
</head>
<body>
  <div class="report-container">
    <!-- CABECERA -->
    <div class="header">
      <h1>VetRepro Beef AI - Informe del Agente Inteligente</h1>
      <p>Dictamen Experto de Eficiencia y Salud Reproductiva Basado en Reglas Simbólicas</p>
      <div class="meta-bar">
        <span>📅 <strong>Fecha del Análisis:</strong> {fecha_analisis}</span>
        <span>🐄 <strong>Censo Evaluado:</strong> {total} animales</span>
        <span>🧠 <strong>Motor:</strong> Inferencia Simbólica Determinista v1.0</span>
      </div>
    </div>

    <!-- SECCIÓN 1: RESUMEN GENERAL -->
    <div class="section">
      <h2 class="section-title">📊 Sección 1: Resumen General y Distribución de Alertas</h2>
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-val">{total}</span>
          <span class="kpi-label">Total Animales</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-val text-red">{rojas}</span>
          <span class="kpi-label">Riesgo Alto (Alerta Roja)</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-val text-yellow">{amarillas}</span>
          <span class="kpi-label">Seguimiento (Alerta Amarilla)</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-val text-green">{verdes}</span>
          <span class="kpi-label">Sin Alertas Críticas</span>
        </div>
      </div>
      <p>
        <strong>Diagnóstico Poblacional:</strong> Se identificaron <strong>{rojas}</strong> animales con riesgo reproductivo severo 
        asociados primordialmente a condición corporal crítica y retraso en el retorno a la ciclicidad posparto. Adicionalmente, 
        <strong>{amarillas}</strong> hembras requieren intervención por repetición de servicios o confirmación ecográfica pendiente.
      </p>
    </div>

    <!-- SECCIÓN 2: ANÁLISIS REPRODUCTIVO INDIVIDUAL -->
    <div class="section">
      <h2 class="section-title">🔬 Sección 2: Análisis Reproductivo y Puntuación Heurística de Riesgo</h2>
      <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom: 0.75rem;">
        * La puntuación de riesgo (0-100 pts) es un índice heurístico explicable generado por la activación de reglas veterinarias, 
        diferenciándose estrictamente de una probabilidad estadística empírica.
      </p>
      <table>
        <thead>
          <tr>
            <th>Arete</th>
            <th>Raza / Edad</th>
            <th>CC</th>
            <th>DPP</th>
            <th>Servicios</th>
            <th>Estado</th>
            <th>FPP Est.</th>
            <th>Nivel Riesgo</th>
            <th>Puntaje</th>
            <th>Reglas Activadas</th>
          </tr>
        </thead>
        <tbody>
"""

    for a in analisis_hato:
        dpp_str = f"{a['dpp']} d" if a["dpp"] is not None else "N/A"
        tags_reglas = "".join(f'<span class="rule-tag" title="{html.escape(r["hallazgo"])}">{r["id"]}</span>' for r in a["reglas_activadas"]) or '<span style="color:#94a3b8;">Ninguna</span>'
        
        html_content += f"""
          <tr>
            <td><strong>{html.escape(a['arete'])}</strong></td>
            <td>{html.escape(a['raza'])}<br><small>{a['edad']} años</small></td>
            <td><strong>{a['condicion_corporal']:.2f}</strong></td>
            <td>{dpp_str}</td>
            <td>{a['servicios']}</td>
            <td>{html.escape(a['estado_reproductivo'])}</td>
            <td><small>{a['fpp_estimada']}</small></td>
            <td><span class="badge {a['badge_class']}">{a['categoria_riesgo']}</span></td>
            <td><strong>{a['score_riesgo']} / 100</strong></td>
            <td>{tags_reglas}</td>
          </tr>
        """

    html_content += """
        </tbody>
      </table>
    </div>

    <!-- SECCIÓN 3: DIAGNÓSTICO DIFERENCIAL -->
    <div class="section">
      <h2 class="section-title">🩺 Sección 3: Diagnóstico Diferencial y Justificación Fisiológica</h2>
"""

    if not prioritarios:
        html_content += "<p>No se encontraron animales con patologías o alertas prioritarias activas.</p>"
    else:
        for a in prioritarios:
            html_content += f"""
            <div class="diff-box">
              <h3 style="font-size: 1.05rem; margin-bottom: 0.35rem; color: #9a3412;">
                Vaca {html.escape(a['arete'])} ({html.escape(a['raza'])}) - {a['categoria_riesgo']} [Score: {a['score_riesgo']} pts]
              </h3>
              <p style="font-size: 0.9rem; margin-bottom: 0.5rem;">
                <strong>Sospechas Clínicas:</strong> {', '.join(a['diagnosticos_diferenciales']) if a['diagnosticos_diferenciales'] else 'Sin anomalías registradas.'}
              </p>
              <div style="font-size: 0.88rem; background: #ffffff; padding: 0.65rem; border-radius: 4px; border: 1px solid #fed7aa;">
                <strong>Pruebas complementarias sugeridas por el sistema:</strong>
                <ul style="margin-left: 1.25rem; margin-top: 0.25rem;">
            """
            for p in a["pruebas_sugeridas"]:
                html_content += f"<li><strong>{html.escape(p['prueba'])}</strong> ({p['prioridad']}): {html.escape(p['justificacion'])}</li>"

            html_content += """
                </ul>
              </div>
            </div>
            """

    banner_class = "deficit" if balance_nutri["estado"] == "DEFICIT" else ""
    html_content += f"""
    </div>

    <!-- SECCIÓN 4: BALANCE NUTRICIONAL DE MATERIA SECA -->
    <div class="section">
      <h2 class="section-title">🌱 Sección 4: Balance Nutricional de Materia Seca (Forraje)</h2>
      <p>
        Evaluación de la capacidad de sustentación forrajera del hato bovino basada en consumo voluntario estándar de materia seca.
      </p>
      
      <div class="kpi-grid" style="margin-top: 1rem;">
        <div class="kpi-card">
          <span class="kpi-val">{balance_nutri['total_animales']}</span>
          <span class="kpi-label">Cabezas Evaluadas</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-val">{balance_nutri['requerimiento_total_kg_ms']:.1f} kg</span>
          <span class="kpi-label">Demanda Total (kg MS/día)</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-val">{balance_nutri['disponibilidad_diaria_kg_ms']:.1f} kg</span>
          <span class="kpi-label">Oferta Neta de Potrero</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-val {'text-red' if balance_nutri['balance_kg_ms'] < 0 else 'text-green'}">
            {'+' if balance_nutri['balance_kg_ms'] > 0 else ''}{balance_nutri['balance_kg_ms']:.1f} kg
          </span>
          <span class="kpi-label">Balance ({balance_nutri['porcentaje_cobertura']:.1f}%)</span>
        </div>
      </div>

      <div class="nutri-banner {banner_class}">
        <strong>Dictamen Nutricional:</strong> {balance_nutri['interpretacion']}
      </div>
    </div>

    <!-- SECCIÓN 5: CONCLUSIONES Y RECOMENDACIONES -->
    <div class="section">
      <h2 class="section-title">📌 Sección 5: Conclusiones y Recomendaciones Zootécnicas</h2>
      <div style="background: #f8fafc; border: 1px solid var(--border); border-radius: 8px; padding: 1.25rem;">
        <h4 style="color: var(--primary); margin-bottom: 0.5rem;">Plan de Acción Inmediato para la Manga:</h4>
        <ol style="margin-left: 1.5rem; line-height: 1.7; font-size: 0.92rem;">
          <li><strong>Intervención Nutricional:</strong> Separar a las vacas con CC < 2.5 y proveer oferta preferencial o suplemento concentrado rico en precursores glucogénicos.</li>
          <li><strong>Jornada de Ultrasonografía:</strong> Programar paso por manga para evaluar animales con >35 días post-IA y vacas con >90 DPP sin celo observado.</li>
          <li><strong>Auditoría de Inseminación:</strong> En las vacas repetidoras (≥3 servicios), verificar termo criogénico, lote de pajillas y realizar citología uterina antes de reintentar el servicio.</li>
          <li><strong>Ajuste Forrajero:</strong> Monitorear rotación de potreros para corregir el balance de materia seca y evitar caídas en la fertilidad estacional.</li>
        </ol>
      </div>

      <div class="alert-box">
        <strong>⚠️ AVISO ACADÉMICO / RESPONSABILIDAD PROFESIONAL:</strong> 
        Este informe técnico ha sido generado de manera automatizada por el motor de inferencia de <em>VetRepro Beef AI</em> como proyecto de Inteligencia Artificial. Constituye un soporte de apoyo a la decisión zootécnica y no reemplaza la inspección clínica veterinaria presencial, la palpación rectal ni los análisis oficiales de laboratorio.
      </div>
    </div>

  </div>
</body>
</html>
"""

    with open(output_path, "w", encoding="utf-8") as f:
        f.write(html_content)

    return output_path


# =============================================================================
# PUNTO DE ENTRADA PRINCIPAL (CLI)
# =============================================================================
def main():
    print("=" * 75)
    print(" VetRepro Beef AI - Sistema Experto de Salud Reproductiva Bovina")
    print(" Motor de Inferencia Simbólica y Evaluación Zootécnica en Ganado de Carne")
    print("=" * 75)

    if len(sys.argv) < 2:
        print("\n[ERROR] Archivo de entrada no especificado.")
        print("Uso correcto:")
        print("    python agente.py datos_hato.json")
        sys.exit(1)

    json_file_path = sys.argv[1]

    if not os.path.exists(json_file_path):
        print(f"\n[ERROR] El archivo '{json_file_path}' no fue encontrado en el directorio de trabajo.")
        sys.exit(1)

    print(f"\n[1/4] Leyendo registros zootécnicos desde: {json_file_path}...")
    try:
        with open(json_file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except json.JSONDecodeError as err:
        print(f"[ERROR] El archivo '{json_file_path}' contiene un formato JSON inválido: {err}")
        sys.exit(1)
    except Exception as err:
        print(f"[ERROR] No se pudo leer el archivo: {err}")
        sys.exit(1)

    # Extracción de entidades
    animales = data.get("animales", [])
    if not isinstance(animales, list):
        print("[ERROR] El nodo 'animales' del JSON debe ser una lista.")
        sys.exit(1)

    params_nutri = data.get("parametrosMateriaSeca", {})
    fecha_generacion = data.get("fechaGeneracion", datetime.now().strftime("%Y-%m-%d %H:%M:%S"))

    print(f"      Total de animales recibidos: {len(animales)}")

    # MÓDULO B: Nutrición
    print("\n[2/4] Ejecutando Módulo B: Balance de Materia Seca...")
    balance_nutri = calcular_balance_materia_seca(len(animales), params_nutri)
    print(f"      Requerimiento Total: {balance_nutri['requerimiento_total_kg_ms']:.1f} kg MS/día")
    print(f"      Disponibilidad Potrero: {balance_nutri['disponibilidad_diaria_kg_ms']:.1f} kg MS/día")
    print(f"      Balance Estimado: {balance_nutri['balance_kg_ms']:.1f} kg MS/día ({balance_nutri['porcentaje_cobertura']:.1f}% cobertura)")

    # MÓDULOS A y C: Inferencia Experta
    print("\n[3/4] Ejecutando Módulos A y C: Motor de Inferencia Veterinaria...")
    analisis_resultados = []
    alertas_conteo = {"ALTO": 0, "MEDIO": 0, "BAJO": 0}

    for idx, animal in enumerate(animales, 1):
        res = analizar_animal(animal)
        analisis_resultados.append(res)
        if "ALTO" in res["categoria_riesgo"]:
            alertas_conteo["ALTO"] += 1
        elif "MEDIO" in res["categoria_riesgo"]:
            alertas_conteo["MEDIO"] += 1
        else:
            alertas_conteo["BAJO"] += 1

    print(f"      Evaluación finalizada:")
    print(f"      - Alerta Roja (Riesgo Alto): {alertas_conteo['ALTO']}")
    print(f"      - Alerta Amarilla (Seguimiento): {alertas_conteo['MEDIO']}")
    print(f"      - Estado Verde (Sin alertas críticas): {alertas_conteo['BAJO']}")

    # Generación de resultado_agente.html
    output_html_name = "resultado_agente.html"
    print(f"\n[4/4] Generando informe técnico consolidado: {output_html_name}...")
    try:
        reporte_path = generar_reporte_html(analisis_resultados, balance_nutri, fecha_generacion, output_html_name)
        print(f"      ✅ Informe generado con éxito: {os.path.abspath(reporte_path)}")
    except Exception as err:
        print(f"[ERROR] Falla al generar el documento HTML: {err}")
        sys.exit(1)

    print("\n" + "=" * 75)
    print(" Proceso del Agente Inteligente completado satisfactoriamente.")
    print(" Para visualizar el informe:")
    print(" 1. Abra 'resultado_agente.html' en su navegador web, o")
    print(" 2. En la aplicación web presione 'Cargar Resultado del Agente'.")
    print("=" * 75 + "\n")


if __name__ == "__main__":
    main()
