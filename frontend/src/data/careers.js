import tecmnCatalog from './tecnmCatalog.json'

export const GEM_CATEGORIES = {
  tech: { label: 'Tecnología', color: '#55e8ff', field: 'Sistemas · Mecatrónica · TIC · Informática · IA · Ciencia de Datos' },
  industry: { label: 'Industria', color: '#ff9f1c', field: 'Industrial · Química · Mecánica · Electromecánica · Automotriz · Ferroviaria' },
  construction: { label: 'Construcción', color: '#e7bd73', field: 'Civil · Arquitectura · Diseño Industrial' },
  energy: { label: 'Energía y electrónica', color: '#ffe16a', field: 'Electrónica · Energías Renovables · Eléctrica · Ambiental' },
  business: { label: 'Negocios', color: '#6df2a3', field: 'Gestión Empresarial · Administración · Contaduría · Logística · Turismo' },
  life: { label: 'Ciencias de la vida', color: '#ff708d', field: 'Bioquímica · Biomédica · Biología' },
}

export const HERO_SPRITES = {
  tech: '/assets/heroe-tecnologia.jpg',
  industry: '/assets/heroe-industria.jpg',
  construction: '/assets/heroe-construccion.jpg',
  energy: '/assets/heroe-energia.jpg',
  business: '/assets/heroe-negocios.jpg',
  life: '/assets/heroe-vida.jpg',
  morosBoss: '/assets/moros-edunexa-attack-grid.png',
}

export const HERO_ARCADE_DETAILS = {
  tech: { subtitle: 'Ideas rápidas, soluciones brillantes', story: 'En los pasillos del Tec, convierte señales y código en rutas para escapar del caos. Representa la curiosidad que conecta sistemas, máquinas e inteligencia artificial.', attributes: { power: 3, cadence: 5, mobility: 5 }, special: 'Ráfagas rápidas de dardos de datos que atraviesan objetivos alineados.', careers: ['Sistemas', 'Mecatrónica', 'TIC', 'Informática', 'IA', 'Ciencia de Datos'] },
  industry: { subtitle: 'Fuerza, precisión y trabajo en equipo', story: 'Forja una salida entre máquinas fuera de control y protege a su equipo con ingeniería práctica. Representa a quienes mejoran procesos y construyen soluciones resistentes.', attributes: { power: 5, cadence: 3, mobility: 3 }, special: 'Remaches de cobre de gran impacto que golpean con fuerza y abren paso.', careers: ['Industrial', 'Química', 'Mecánica', 'Electromecánica', 'Automotriz', 'Ferroviaria'] },
  construction: { subtitle: 'Cada obstáculo puede volverse camino', story: 'Lee el terreno de Iztapalapa y transforma ruinas en rutas seguras. Representa a quienes imaginan infraestructura y espacios útiles para toda la comunidad.', attributes: { power: 4, cadence: 3, mobility: 3 }, special: 'Ondas expansivas de piedra que despejan varios objetivos cercanos.', careers: ['Civil', 'Arquitectura', 'Diseño Industrial'] },
  energy: { subtitle: 'Energía limpia para cambiar el rumbo', story: 'Canaliza la electricidad del dominio para devolverle luz a la ciudad. Representa la creatividad que une electrónica, energía y cuidado ambiental.', attributes: { power: 4, cadence: 4, mobility: 4 }, special: 'Rayos en cadena que saltan entre enemigos y brillan como jade.', careers: ['Electrónica', 'Eléctrica', 'Energías Renovables', 'Ambiental'] },
  business: { subtitle: 'Estrategia que mueve a todo el equipo', story: 'Encuentra oportunidades incluso cuando todo parece perdido y coordina recursos para avanzar. Representa a quienes convierten ideas en proyectos que sí llegan a la meta.', attributes: { power: 3, cadence: 4, mobility: 5 }, special: 'Ondas de estrategia que se expanden y alcanzan objetivos en grupo.', careers: ['Gestión Empresarial', 'Administración', 'Contaduría', 'Logística', 'Turismo'] },
  life: { subtitle: 'Ciencia para proteger lo que vive', story: 'Usa su conocimiento de los sistemas vivos para sanar el terreno y cuidar a quienes lo habitan. Representa la investigación que mejora la salud y el entorno.', attributes: { power: 3, cadence: 4, mobility: 4 }, special: 'Semillas luminosas que se dispersan y dejan una onda protectora.', careers: ['Bioquímica', 'Biomédica', 'Biología'] },
}

export const CAREER_CATALOG = [
  { name: 'Ciencia de Datos e Inteligencia Artificial', category: 'tech', profile: 'Modela datos, crea sistemas predictivos y aplica aprendizaje automático para resolver problemas reales.', skills: ['Estadística y pensamiento lógico', 'Programación y modelado de datos'], tools: ['Python', 'SQL', 'Jupyter', 'TensorFlow'], roles: ['Analista de datos', 'Científico de datos', 'Ingeniero de machine learning'], sectors: ['Fintech', 'Tecnología', 'Salud digital'], egresoBullets: ['Diseñar y entrenar modelos de machine learning para predecir tendencias', 'Procesar y analizar grandes volúmenes de datos con herramientas estadísticas', 'Comunicar hallazgos técnicos a equipos no especializados', 'Desarrollar pipelines de datos automatizados para producción'], workplaces: ['Empresas de tecnología', 'Laboratorios de investigación', 'Instituciones financieras', 'Startups de salud digital'] },
  { name: 'Desarrollo de Software', category: 'tech', profile: 'Diseña, programa, prueba y mantiene aplicaciones web, móviles y servicios digitales.', skills: ['Arquitectura de software', 'Trabajo ágil en equipo'], tools: ['JavaScript', 'Java', 'Git', 'Cloud'], roles: ['Desarrollador full stack', 'Backend developer', 'QA automation'], sectors: ['Tecnología', 'Banca', 'Comercio digital'], egresoBullets: ['Desarrollar aplicaciones web y móviles con frameworks modernos', 'Implementar APIs RESTful y servicios en la nube', 'Aplicar metodologías ágiles para entregas iterativas', 'Realizar pruebas automatizadas y garantizar la calidad del código'], workplaces: ['Empresas de software', 'Bancos y fintechs', 'Agencias de desarrollo', 'Empresas de comercio electrónico'] },
  { name: 'Ciberseguridad', category: 'tech', profile: 'Protege redes, aplicaciones y datos mediante análisis de riesgos, pruebas y respuesta a incidentes.', skills: ['Análisis de vulnerabilidades', 'Redes y respuesta a incidentes'], tools: ['Linux', 'SIEM', 'Wireshark', 'Python'], roles: ['Analista SOC', 'Consultor de seguridad', 'Pentester junior'], sectors: ['Banca', 'Telecomunicaciones', 'Gobierno'], egresoBullets: ['Realizar auditorías de seguridad y pruebas de penetración', 'Monitorear redes y sistemas para detectar amenazas en tiempo real', 'Diseñar políticas de seguridad y planes de respuesta a incidentes', 'Aplicar marcos normativos como ISO 27001 y NIST'], workplaces: ['Centros de operaciones de seguridad (SOC)', 'Consultoras de ciberseguridad', 'Instituciones gubernamentales', 'Empresas de telecomunicaciones'] },
  { name: 'Ingeniería en Sistemas Computacionales', category: 'tech', profile: 'Integra software, bases de datos, redes y servicios en la nube para crear soluciones escalables.', skills: ['Diseño de sistemas', 'Resolución de problemas complejos'], tools: ['Java', 'Python', 'SQL', 'AWS/Azure'], roles: ['Ingeniero de software', 'Arquitecto de soluciones', 'Desarrollador cloud'], sectors: ['Tecnología', 'Finanzas', 'Telecomunicaciones'], egresoBullets: ['Diseñar arquitecturas de sistemas distribuidos y escalables', 'Administrar bases de datos relacionales y no relacionales', 'Implementar infraestructura en la nube con servicios gestionados', 'Coordinar equipos multidisciplinarios en proyectos de TI'], workplaces: ['Empresas de tecnología', 'Proveedores de servicios cloud', 'Instituciones financieras', 'Organizaciones gubernamentales'] },
  { name: 'Diseño UX/UI', category: 'design', profile: 'Investiga necesidades, prototipa interfaces y mejora la experiencia de uso de productos digitales.', skills: ['Investigación con usuarios', 'Prototipado y diseño de interacción'], tools: ['Figma', 'FigJam', 'Design systems', 'Prototipos'], roles: ['UX designer', 'UI designer', 'Product designer'], sectors: ['Tecnología', 'Agencias', 'Servicios financieros'], egresoBullets: ['Realizar investigación con usuarios para identificar necesidades', 'Crear prototipos interactivos y validarlos con pruebas de usabilidad', 'Diseñar sistemas de diseño consistentes y escalables', 'Colaborar con equipos de desarrollo para implementar interfaces'], workplaces: ['Agencias de diseño digital', 'Empresas de tecnología', 'Startups', 'Departamentos de producto de bancos'] },
  { name: 'Diseño y Comunicación Visual', category: 'design', profile: 'Comunica ideas con sistemas visuales, identidad de marca, ilustración y medios digitales.', skills: ['Dirección de arte', 'Narrativa visual y tipografía'], tools: ['Adobe Creative Cloud', 'Figma', 'Motion graphics'], roles: ['Diseñador visual', 'Director de arte', 'Diseñador de contenido'], sectors: ['Medios', 'Publicidad', 'Comercio digital'], egresoBullets: ['Crear identidades visuales y sistemas de marca completos', 'Diseñar piezas gráficas para medios impresos y digitales', 'Producir animaciones y motion graphics para campañas', 'Dirigir equipos creativos en proyectos de comunicación'], workplaces: ['Agencias de publicidad', 'Estudios de diseño', 'Departamentos de comunicación corporativa', 'Medios de comunicación'] },
  { name: 'Arquitectura', category: 'design', profile: 'Proyecta espacios funcionales y sustentables combinando creatividad, representación y conocimientos técnicos.', skills: ['Diseño espacial', 'Representación y coordinación de proyectos'], tools: ['AutoCAD', 'Revit/BIM', 'SketchUp'], roles: ['Arquitecto proyectista', 'Modelador BIM', 'Coordinador de proyecto'], sectors: ['Construcción', 'Diseño urbano', 'Consultoría'], egresoBullets: ['Proyectar edificaciones residenciales, comerciales e institucionales', 'Elaborar modelos BIM para coordinación de proyectos', 'Aplicar normativas de construcción y sustentabilidad', 'Supervisar obras y garantizar la calidad constructiva'], workplaces: ['Estudios de arquitectura', 'Empresas constructoras', 'Gobiernos locales', 'Consultoras de diseño urbano'] },
  { name: 'Animación y Arte Digital', category: 'design', profile: 'Crea piezas audiovisuales, personajes, entornos y experiencias interactivas para distintas plataformas.', skills: ['Narrativa audiovisual', 'Modelado y animación'], tools: ['Blender', 'After Effects', 'Unity'], roles: ['Artista 3D', 'Animador', 'Diseñador de motion graphics'], sectors: ['Videojuegos', 'Cine y medios', 'Publicidad'], egresoBullets: ['Modelar y animar personajes y entornos en 3D', 'Crear secuencias de animación 2D y 3D para cine y TV', 'Diseñar efectos visuales y composiciones digitales', 'Desarrollar assets y experiencias interactivas para videojuegos'], workplaces: ['Estudios de animación', 'Estudios de videojuegos', 'Productoras de cine y TV', 'Agencias de publicidad'] },
  { name: 'Ingeniería en Gestión Empresarial', category: 'business', profile: 'Mejora procesos, coordina proyectos y desarrolla estrategias para que las organizaciones crezcan.', skills: ['Liderazgo y gestión de proyectos', 'Análisis financiero y de procesos'], tools: ['Excel/Power BI', 'ERP', 'Métodos ágiles'], roles: ['Analista de negocio', 'Gerente de proyectos', 'Consultor de procesos'], sectors: ['Consultoría', 'Manufactura', 'Servicios financieros'], egresoBullets: ['Diagnosticar y rediseñar procesos organizacionales', 'Gestionar proyectos con metodologías ágiles y tradicionales', 'Analizar indicadores financieros y de desempeño', 'Liderar equipos multidisciplinarios hacia objetivos estratégicos'], workplaces: ['Consultoras de gestión', 'Empresas manufactureras', 'Instituciones financieras', 'Organizaciones gubernamentales'] },
  { name: 'Finanzas y Analítica de Negocios', category: 'business', profile: 'Interpreta información financiera y de mercado para apoyar inversiones y decisiones estratégicas.', skills: ['Planeación financiera', 'Análisis cuantitativo y de riesgos'], tools: ['Excel', 'Power BI', 'SQL', 'Python'], roles: ['Analista financiero', 'Analista de riesgos', 'FP&A analyst'], sectors: ['Banca', 'Fintech', 'Consultoría'], egresoBullets: ['Elaborar estados financieros y proyecciones presupuestales', 'Analizar riesgos de mercado y crediticios con modelos cuantitativos', 'Diseñar dashboards de indicadores para la toma de decisiones', 'Evaluar inversiones y proyectos con criterios financieros'], workplaces: ['Bancos y casas de bolsa', 'Empresas de fintech', 'Consultoras financieras', 'Departamentos de finanzas corporativas'] },
  { name: 'Mercadotecnia Digital', category: 'business', profile: 'Diseña estrategias de marca y crecimiento a partir del comportamiento de audiencias y métricas digitales.', skills: ['Estrategia de contenido', 'Medición de campañas y conversión'], tools: ['Analytics', 'CRM', 'SEO/SEM'], roles: ['Growth marketer', 'Estratega digital', 'Analista de marketing'], sectors: ['Comercio electrónico', 'Medios', 'Servicios'], egresoBullets: ['Diseñar y ejecutar campañas de marketing digital multicanal', 'Analizar métricas de conversión y optimizar el ROI', 'Gestionar comunidades y contenido en redes sociales', 'Implementar estrategias de SEO y SEM para mejorar el posicionamiento'], workplaces: ['Agencias de marketing digital', 'Empresas de comercio electrónico', 'Departamentos de marketing corporativo', 'Startups'] },
  { name: 'Comercio y Negocios Internacionales', category: 'business', profile: 'Coordina operaciones globales, logística, negociación y cumplimiento de comercio exterior.', skills: ['Negociación intercultural', 'Logística y análisis de mercados'], tools: ['ERP', 'Excel', 'Sistemas aduanales'], roles: ['Especialista de comercio exterior', 'Comprador estratégico', 'Coordinador logístico'], sectors: ['Manufactura', 'Logística', 'Comercio internacional'], egresoBullets: ['Gestionar operaciones de importación y exportación', 'Negociar contratos comerciales con socios internacionales', 'Optimizar cadenas de suministro globales', 'Aplicar regulaciones aduaneras y tratados de libre comercio'], workplaces: ['Empresas exportadoras', 'Aduanas y agencias aduanales', 'Operadores logísticos', 'Cámaras de comercio'] },
  { name: 'Ingeniería Mecatrónica', category: 'engineering', profile: 'Integra mecánica, electrónica y programación para automatizar máquinas, robots y procesos industriales.', skills: ['Control y automatización', 'Diseño y diagnóstico de sistemas electromecánicos'], tools: ['PLC', 'CAD/CAM', 'Arduino', 'MATLAB'], roles: ['Ingeniero de automatización', 'Integrador robótico', 'Ingeniero de control'], sectors: ['Automotriz', 'Manufactura avanzada', 'Aeroespacial'], egresoBullets: ['Diseñar sistemas de control automático para procesos industriales', 'Programar controladores lógicos programables (PLC)', 'Integrar sensores, actuadores y sistemas de visión artificial', 'Desarrollar prototipos de dispositivos electromecánicos'], workplaces: ['Fábricas de manufactura', 'Empresas de automatización industrial', 'Laboratorios de robótica', 'Empresas aeroespaciales'] },
  { name: 'Robótica Industrial', category: 'engineering', profile: 'Programa e integra robots y celdas automatizadas para mejorar seguridad, calidad y productividad.', skills: ['Programación de robots', 'Integración de sensores y control'], tools: ['ROS', 'PLC', 'Robots ABB/FANUC', 'CAD'], roles: ['Programador de robots', 'Integrador de celdas', 'Ingeniero de mantenimiento predictivo'], sectors: ['Automotriz', 'Electrónica', 'Manufactura'], egresoBullets: ['Programar y calibrar robots industriales para tareas repetitivas', 'Integrar celdas de manufactura automatizadas', 'Implementar sistemas de mantenimiento predictivo', 'Diseñar estaciones de trabajo colaborativas humano-robot'], workplaces: ['Planta automotriz', 'Fábricas de electrónica', 'Empresas de integración de sistemas', 'Centros de investigación en robótica'] },
  { name: 'Ingeniería Industrial', category: 'engineering', profile: 'Optimiza sistemas de producción, calidad, logística y operaciones con herramientas de ingeniería.', skills: ['Investigación de operaciones', 'Mejora continua y gestión de calidad'], tools: ['Lean Six Sigma', 'SAP', 'Power BI'], roles: ['Director de operaciones', 'Ingeniero de procesos', 'Analista de cadena de suministro'], sectors: ['Manufactura', 'Logística', 'Consultoría'], egresoBullets: ['Optimizar líneas de producción con metodologías Lean', 'Gestionar la calidad con estándares ISO y Six Sigma', 'Diseñar redes de distribución y logística eficiente', 'Analizar datos operativos para mejorar la productividad'], workplaces: ['Empresas manufactureras', 'Centros de distribución y logística', 'Consultoras de operaciones', 'Hospitales y centros de salud'] },
  { name: 'Ingeniería Eléctrica y Electrónica', category: 'engineering', profile: 'Diseña, instala y mantiene sistemas eléctricos, electrónicos, de potencia y control.', skills: ['Circuitos y sistemas de potencia', 'Instrumentación y diagnóstico'], tools: ['MATLAB/Simulink', 'SPICE', 'PLC'], roles: ['Ingeniero de diseño electrónico', 'Ingeniero de potencia', 'Especialista de control'], sectors: ['Energía', 'Telecomunicaciones', 'Automotriz'], egresoBullets: ['Diseñar circuitos electrónicos y sistemas de potencia', 'Instalar y mantener redes eléctricas de distribución', 'Desarrollar sistemas de control y automatización', 'Implementar soluciones de energías renovables'], workplaces: ['Compañías eléctricas', 'Empresas de telecomunicaciones', 'Fábricas de equipos electrónicos', 'Consultoras de ingeniería eléctrica'] },
  { name: 'Ingeniería Civil', category: 'engineering', profile: 'Planea y supervisa infraestructura, estructuras y obras considerando seguridad, costos y sustentabilidad.', skills: ['Análisis estructural', 'Gestión y supervisión de obra'], tools: ['AutoCAD', 'Civil 3D', 'SAP2000'], roles: ['Ingeniero estructural', 'Residente de obra', 'Coordinador BIM'], sectors: ['Construcción', 'Infraestructura pública', 'Consultoría'], egresoBullets: ['Diseñar estructuras de concreto, acero y madera', 'Supervisar la ejecución de obras civiles y de infraestructura', 'Elaborar presupuestos y programación de obra', 'Aplicar normativas sísmicas y de construcción sustentable'], workplaces: ['Empresas constructoras', 'Gobiernos estatales y federales', 'Consultoras de ingeniería', 'Desarrolladoras inmobiliarias'] },
  { name: 'Biotecnología', category: 'social', profile: 'Aplica biología, química y tecnología para crear soluciones en salud, alimentos, ambiente e industria.', skills: ['Investigación experimental', 'Análisis de procesos biológicos'], tools: ['PCR', 'Cultivo celular', 'Bioinformática'], roles: ['Analista de laboratorio', 'Especialista de bioprocesos', 'Investigador de I+D'], sectors: ['Farmacéutica', 'Alimentos', 'Biotecnología ambiental'], egresoBullets: ['Diseñar y ejecutar experimentos de biología molecular', 'Desarrollar bioprocesos para producción de compuestos', 'Analizar datos genómicos con herramientas de bioinformática', 'Aplicar normas de bioseguridad y calidad en laboratorio'], workplaces: ['Laboratorios farmacéuticos', 'Empresas de alimentos y bebidas', 'Centros de investigación', 'Empresas de biotecnología ambiental'] },
  { name: 'Medicina', category: 'social', profile: 'Promueve la salud, previene enfermedades y participa en diagnóstico y atención con responsabilidad ética.', skills: ['Razonamiento clínico', 'Comunicación y atención centrada en personas'], tools: ['Expediente clínico', 'Métodos diagnósticos', 'Investigación clínica'], roles: ['Médico general', 'Investigador clínico', 'Médico de salud pública'], sectors: ['Hospitales', 'Clínicas', 'Salud pública'], egresoBullets: ['Diagnosticar y tratar enfermedades con enfoque basado en evidencia', 'Realizar procedimientos clínicos y quirúrgicos básicos', 'Promover la prevención y educación para la salud', 'Participar en investigación clínica y ensayos terapéuticos'], workplaces: ['Hospitales públicos y privados', 'Clínicas y consultorios', 'Instituciones de salud pública', 'Centros de investigación médica'] },
  { name: 'Enfermería', category: 'social', profile: 'Brinda cuidados integrales, educación para la salud y apoyo clínico a personas y comunidades.', skills: ['Valoración y cuidado clínico', 'Respuesta ante emergencias y trabajo colaborativo'], tools: ['Monitoreo clínico', 'Expediente electrónico', 'Protocolos de atención'], roles: ['Enfermero clínico', 'Enfermero especialista', 'Coordinador de cuidados'], sectors: ['Hospitales', 'Clínicas', 'Atención comunitaria'], egresoBullets: ['Realizar valoración integral del paciente y planificar cuidados', 'Administrar medicamentos y tratamientos según prescripción', 'Coordinar equipos interdisciplinarios en unidades clínicas', 'Educar a pacientes y familias sobre autocuidado'], workplaces: ['Hospitales generales y especializados', 'Clínicas y centros de salud', 'Hogares de cuidado prolongado', 'Unidades de atención domiciliaria'] },
  { name: 'Psicología', category: 'social', profile: 'Estudia la conducta y los procesos mentales, y diseña estrategias de evaluación, acompañamiento e intervención.', skills: ['Evaluación psicológica', 'Escucha, ética e intervención basada en evidencia'], tools: ['Psicometría', 'Entrevista clínica', 'Análisis de investigación'], roles: ['Psicólogo clínico', 'Especialista en desarrollo organizacional', 'Orientador educativo'], sectors: ['Salud', 'Educación', 'Recursos humanos'], salaryMonthly: 16136, egresoBullets: ['Aplicar instrumentos de evaluación psicológica estandarizados', 'Diseñar programas de intervención clínica y comunitaria', 'Realizar orientación vocacional y educativa', 'Investigar procesos cognitivos y conductuales'], workplaces: ['Consultorios privados', 'Hospitales y clínicas', 'Escuelas y universidades', 'Empresas de recursos humanos'] },
  { name: 'Salud Pública', category: 'social', profile: 'Analiza las condiciones que influyen en la salud de las comunidades y diseña acciones de prevención.', skills: ['Epidemiología y análisis poblacional', 'Diseño y evaluación de programas'], tools: ['Estadística', 'Sistemas de información en salud', 'SIG'], roles: ['Epidemiólogo', 'Analista de salud pública', 'Coordinador de programas comunitarios'], sectors: ['Gobierno', 'Organizaciones sociales', 'Investigación'], egresoBullets: ['Diseñar y evaluar programas de prevención de enfermedades', 'Analizar datos epidemiológicos para identificar riesgos poblacionales', 'Elaborar políticas de salud basadas en evidencia', 'Coordinar campañas de vacunación y promoción de la salud'], workplaces: ['Secretarías de salud', 'Organizaciones internacionales de salud', 'Centros de investigación epidemiológica', 'ONGs de salud comunitaria'] },
  { name: 'Derecho', category: 'law', profile: 'Interpreta y aplica el marco jurídico para asesorar, representar y proteger los derechos de personas y organizaciones.', skills: ['Argumentación oral y escrita', 'Análisis jurídico, ética y negociación'], tools: ['Constitución y códigos', 'Investigación jurídica', 'Mediación'], roles: ['Abogado corporativo', 'Litigante', 'Asesor jurídico', 'Defensor público'], sectors: ['Despachos', 'Empresas', 'Gobierno y justicia'], salaryMonthly: 19494, egresoBullets: ['Redactar contratos, demandas y recursos legales', 'Representar a clientes en juicios y procedimientos administrativos', 'Asesorar a empresas en cumplimiento normativo y compliance', 'Mediar conflictos y negociar acuerdos extrajudiciales'], workplaces: ['Despachos de abogados', 'Departamentos jurídicos de empresas', 'Tribunales y juzgados', 'Defensorías públicas'] },
  { name: 'Criminología y Criminalística', category: 'law', profile: 'Estudia el fenómeno delictivo y apoya la investigación de hechos con métodos científicos y enfoque de derechos humanos.', skills: ['Análisis de evidencia', 'Prevención y evaluación de riesgos'], tools: ['Metodología pericial', 'Cadena de custodia', 'Sistemas de información'], roles: ['Perito criminalista', 'Analista de prevención', 'Investigador forense'], sectors: ['Fiscalías', 'Seguridad pública', 'Consultoría'], salaryMonthly: 19494, egresoBullets: ['Analizar escenas del crimen y recolectar evidencia forense', 'Elaborar peritajes y dictámenes técnicos', 'Diseñar programas de prevención del delito', 'Aplicar protocolos de cadena de custodia'], workplaces: ['Fiscalías y ministerios públicos', 'Laboratorios forenses', 'Secretarías de seguridad pública', 'Consultoras de seguridad'] },
  { name: 'Ciencias Políticas y Administración Pública', category: 'law', profile: 'Analiza instituciones y políticas públicas para diseñar soluciones a retos sociales y mejorar servicios gubernamentales.', skills: ['Evaluación de políticas', 'Investigación social y comunicación pública'], tools: ['Análisis estadístico', 'Gestión pública', 'Transparencia'], roles: ['Analista de políticas públicas', 'Asesor legislativo', 'Servidor público'], sectors: ['Gobierno', 'Organizaciones civiles', 'Consultoría'], salaryMonthly: 19494, egresoBullets: ['Evaluar el impacto de políticas públicas en la sociedad', 'Diseñar programas gubernamentales basados en evidencia', 'Analizar procesos electorales y participación ciudadana', 'Gestionar recursos públicos con transparencia y eficiencia'], workplaces: ['Gobiernos federales y estatales', 'Legislaturas y congresos', 'Organizaciones de la sociedad civil', 'Think tanks y centros de investigación'] },
  { name: 'Relaciones Internacionales', category: 'law', profile: 'Comprende dinámicas internacionales y participa en cooperación, negociación y análisis de asuntos globales.', skills: ['Negociación intercultural', 'Análisis geopolítico y comunicación'], tools: ['Idiomas', 'Investigación documental', 'Protocolo internacional'], roles: ['Analista internacional', 'Gestor de cooperación', 'Consultor de comercio exterior'], sectors: ['Gobierno', 'Organismos internacionales', 'Empresas globales'], salaryMonthly: 19494, egresoBullets: ['Analizar conflictos y tendencias geopolíticas mundiales', 'Gestionar proyectos de cooperación internacional', 'Negociar acuerdos y tratados entre países', 'Aplicar protocolos diplomáticos y de protocolo internacional'], workplaces: ['Cancillerías y embajadas', 'Organismos internacionales', 'ONGs internacionales', 'Empresas multinacionales'] },
  { name: 'Pedagogía y Ciencias de la Educación', category: 'humanities', profile: 'Diseña experiencias de aprendizaje y programas educativos para distintos contextos, edades y comunidades.', skills: ['Diseño didáctico', 'Evaluación del aprendizaje y facilitación'], tools: ['LMS', 'Diseño instruccional', 'Investigación educativa'], roles: ['Diseñador instruccional', 'Coordinador académico', 'Consultor educativo'], sectors: ['Escuelas', 'EdTech', 'Capacitación'], salaryMonthly: 15579, egresoBullets: ['Diseñar programas y materiales educativos innovadores', 'Evaluar el aprendizaje con instrumentos válidos y confiables', 'Implementar plataformas de aprendizaje en línea', 'Investigar prácticas pedagógicas para mejorar la enseñanza'], workplaces: ['Escuelas y universidades', 'Empresas de EdTech', 'Institutos de capacitación', 'Gobiernos educativos'] },
  { name: 'Historia', category: 'humanities', profile: 'Investiga e interpreta procesos históricos y culturales para preservar memoria y explicar los cambios sociales.', skills: ['Investigación y pensamiento crítico', 'Escritura y comunicación pública'], tools: ['Archivos', 'Crítica de fuentes', 'Sistemas de información geográfica'], roles: ['Investigador', 'Curador de contenidos', 'Gestor de patrimonio cultural'], sectors: ['Museos', 'Archivos', 'Educación y medios'], salaryMonthly: 19494, egresoBullets: ['Investigar y analizar fuentes primarias y secundarias', 'Elaborar publicaciones académicas y divulgativas', 'Gestionar colecciones y patrimonio cultural', 'Diseñar exposiciones y rutas históricas'], workplaces: ['Museos y centros culturales', 'Archivos nacionales y estatales', 'Universidades e institutos de investigación', 'Medios de comunicación'] },
  { name: 'Filosofía y Ética', category: 'humanities', profile: 'Analiza ideas, valores y argumentos para comprender problemas humanos y participar en deliberación crítica.', skills: ['Argumentación lógica', 'Análisis ético y escritura'], tools: ['Lógica', 'Investigación documental', 'Ética aplicada'], roles: ['Investigador', 'Consultor de ética', 'Editor y divulgador'], sectors: ['Educación', 'Cultura', 'Tecnología responsable'], salaryMonthly: 19494, egresoBullets: ['Analizar problemas éticos con marcos filosóficos', 'Elaborar argumentaciones lógicas rigurosas', 'Investigar corrientes de pensamiento filosófico', 'Aplicar ética a dilemas de tecnología, salud y sociedad'], workplaces: ['Universidades e institutos de investigación', 'Comités de ética hospitalarios', 'Editoriales y medios culturales', 'Empresas de tecnología responsable'] },
  { name: 'Comunicación y Periodismo', category: 'humanities', profile: 'Investiga, verifica y comunica información para audiencias diversas en medios, plataformas y organizaciones.', skills: ['Narrativa y verificación', 'Producción multimedia y pensamiento crítico'], tools: ['Edición audiovisual', 'Analítica de audiencias', 'Gestión de contenidos'], roles: ['Periodista', 'Productor multimedia', 'Comunicador institucional'], sectors: ['Medios', 'Agencias', 'Organizaciones públicas y sociales'], salaryMonthly: 21513, egresoBullets: ['Investigar y verificar información con rigor periodístico', 'Producir contenido multimedia para distintos formatos', 'Gestionar estrategias de comunicación institucional', 'Analizar audiencias y métricas de impacto comunicacional'], workplaces: ['Medios de comunicación impresos y digitales', 'Agencias de noticias', 'Departamentos de comunicación de empresas', 'Organizaciones gubernamentales'] },
]

export function rankGemCategories(gemCounts = {}, gemEffectiveness = {}) {
  const total = Object.values(gemCounts).reduce((sum, count) => sum + Math.max(0, Number(count) || 0), 0)
  return Object.entries(GEM_CATEGORIES).map(([id]) => {
    const share = total ? (Math.max(0, Number(gemCounts[id]) || 0) / total) : 0
    const successRate = gemEffectiveness[id] === undefined ? (share ? 1 : 0) : Math.max(0, Math.min(1, Number(gemEffectiveness[id]) || 0))
    return { id, share, successRate, score: share * 0.65 + successRate * 0.35, count: Number(gemCounts[id]) || 0 }
  }).sort((a, b) => b.score - a.score || b.count - a.count)
}

function inferGemCategory(career) {
  const normalized = `${career.area || ''} ${career.nombre || career.name || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  if (/bioquim|biomed|biolog|biotecn|salud|medic|enfermer/.test(normalized)) return 'life'
  if (/renovable|electr|energia|ambiental/.test(normalized)) return 'energy'
  if (/civil|arquitect|diseno industrial|construccion/.test(normalized)) return 'construction'
  if (/quimic|mecanic|industrial|electromec|automotr|ferrovi|robot|mecatron|manufactur/.test(normalized)) return 'industry'
  if (/gestion|negocio|finanz|contadur|administr|mercado|comercio|logistic|turismo/.test(normalized)) return 'business'
  if (/sistemas|software|informat|tecnolog|datos|inteligencia artificial|ciberseguridad|comput/.test(normalized)) return 'tech'
  const legacy = { tech: 'tech', engineering: 'industry', design: 'construction', business: 'business', social: 'life', law: 'business', humanities: 'business' }
  if (legacy[career.category]) return legacy[career.category]
  if (GEM_CATEGORIES[career.category]) return career.category
  if (/ingenier|automatiz/.test(normalized)) return 'industry'
  if (/diseno|arquitect|arte|visual/.test(normalized)) return 'construction'
  if (/gestion|negocio|finanz|contadur|administr|mercado|comercio/.test(normalized)) return 'business'
  return 'tech'
}

function asList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).map(String)
  if (!value) return []
  return String(value).split(/[\n;,|]+/).map((part) => part.trim()).filter(Boolean)
}

function normalizeCareer(item) {
  const name = item.name || item.nombre
  const labor = item.campoLaboral || []
  const profile = item.perfil || item.perfilEgreso?.resumenCompetencias || item.descripcion || 'Explora conocimientos y experiencias de esta carrera para encontrar tu propio enfoque.'
  const skills = asList(item.skills || item.perfilEgreso?.habilidadesBlandas)
  const tools = asList(item.tools || item.perfilEgreso?.conocimientosTecnicos)
  const roles = asList(item.roles || labor.map((entry) => entry.puestoTrabajo))
  const sectors = asList(item.sectors || labor.map((entry) => entry.sectorEmpresarial))
  const salaryMonthly = item.salaryMonthly || labor.find((entry) => entry.salarioPromedioEstimado || entry.salarioPromedio)?.salarioPromedioEstimado || labor.find((entry) => entry.salarioPromedio)?.salarioPromedio
  return { ...item, name, category: inferGemCategory({ ...item, name }), profile, skills, tools, roles, sectors, salaryMonthly }
}

/** Mix the existing recommendation order with distance according to the student's proximity preference. */
export function rankUniversitiesByProximity(universities = [], finalMetrics = null) {
  const preference = Math.max(0, Math.min(1, Number(finalMetrics?.geolocalizacion) || 0))
  const entries = universities.map((university, index) => ({ university, index }))
  const distance = (entry) => Number.isFinite(Number(entry.university.distanciaKm)) ? Number(entry.university.distanciaKm) : Infinity
  const proximityRank = new Map([...entries]
    .sort((a, b) => distance(a) - distance(b) || a.index - b.index)
    .map((entry, rank) => [entry.index, rank]))
  return entries
    .sort((a, b) => {
      const score = (entry) => entry.index * (1 - preference) + (proximityRank.get(entry.index) ?? entry.index) * preference
      return score(a) - score(b) || a.index - b.index
    })
    .map(({ university }) => university)
}

export function recommendCareers(gemCounts = {}, gemEffectiveness = {}, careerCatalog = CAREER_CATALOG, finalMetrics = null) {
  const ranked = rankGemCategories(gemCounts, gemEffectiveness)
  const familyScores = finalMetrics?.familyScores
  const blendedRanked = familyScores
    ? Object.entries(GEM_CATEGORIES).map(([id]) => ({ id, score: Math.max(0, Math.min(1, Number(familyScores[id]) || 0)) }))
      .sort((a, b) => b.score - a.score)
    : ranked
  // The selected hero already contributes to familyScores. Forcing that family
  // to the front a second time would double-count the choice in career results.
  const strongest = blendedRanked.slice(0, 2)
  const catalogNames = new Set()
  const completeCatalog = [...careerCatalog, ...CAREER_CATALOG].map(normalizeCareer).filter((career) => {
    const key = career.name?.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    if (!key || catalogNames.has(key)) return false
    catalogNames.add(key)
    return true
  })
  // Limit recommendations to the curated local CDMX/Edomex catalog, and keep
  // the exact plantel offer attached to each program.
  const regionalCampuses = (tecmnCatalog.campus || []).filter((campus) => campus.nombre && campus.fuente && Array.isArray(campus.carreras))
  const programOffers = new Map()
  regionalCampuses.forEach((campus) => (campus.carreras || []).forEach((name) => {
    const key = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    const offer = programOffers.get(key) || { name, offeredAt: [] }
    const campusIdentity = campus.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    offer.offeredAt.push({ name: campus.nombre, system: campusIdentity.startsWith('instituto tecnologico') ? 'TecNM' : 'TES Edomex' })
    programOffers.set(key, offer)
  }))
  const regionalProgramCatalog = [...programOffers.values()].map(({ name, offeredAt }) => {
    const normalizedName = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    const detailed = completeCatalog.find((career) => {
      const careerName = career.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      return careerName === normalizedName || careerName.includes(normalizedName) || normalizedName.includes(careerName)
    })
    return detailed
      ? { ...detailed, name, offeredAt }
      : { ...normalizeCareer({ name, profile: `Programa académico publicado por planteles tecnológicos de CDMX y Estado de México. Revisa el sitio oficial del plantel para confirmar modalidad, plan de estudios y convocatoria vigente.` }), offeredAt }
  })
  const categoriesFor = (category) => {
    const legacyByFamily = { tech: ['tech'], industry: ['engineering'], construction: ['design'], energy: ['engineering'], business: ['business', 'law', 'humanities'], life: ['social'] }
    return [category.id, ...(legacyByFamily[category.id] || [])]
  }
  const recommended = []
  const selectedNames = new Set()
  const addFromCategory = (category, limit) => {
    let added = 0
    for (const career of regionalProgramCatalog.filter((item) => categoriesFor(category).includes(item.category))) {
      const key = career.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      if (selectedNames.has(key)) continue
      selectedNames.add(key)
      recommended.push({ ...career, matchScore: Math.round(category.score * 100), gemCategory: category.id })
      added += 1
      if (added >= limit) break
    }
  }
  strongest.forEach((category, categoryIndex) => addFromCategory(category, categoryIndex === 0 ? 3 : 2))
  if (recommended.length < 3) {
    for (const category of blendedRanked) {
      if (strongest.some((item) => item.id === category.id)) continue
      addFromCategory(category, 3 - recommended.length)
      if (recommended.length >= 3) break
    }
  }
  return recommended.slice(0, 5)
}

export function buildGameMetrics(gemCounts = {}, gemEffectiveness = {}, studentLocation = null) {
  const ranks = rankGemCategories(gemCounts, gemEffectiveness)
  const total = ranks.reduce((sum, item) => sum + item.count, 0)
  const shareFor = (ids) => total ? ranks.filter((item) => ids.includes(item.id)).reduce((sum, item) => sum + item.count, 0) / total : 0
  const variety = total ? ranks.filter((item) => item.count > 0).length / Math.min(6, ranks.length) : 0
  return {
    intereses: ranks.length ? ranks[0].score : 0,
    materias: shareFor(['industry', 'energy']),
    estiloVida: shareFor(['construction', 'business']),
    geolocalizacion: studentLocation?.latitud != null && studentLocation?.longitud != null ? 1 : Math.min(1, variety),
  }
}

