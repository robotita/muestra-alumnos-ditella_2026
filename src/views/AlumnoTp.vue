<template>
  <div class="container bg-dark">
    <!--close-->
    <router-link
      :to="{
        path: '/alumno/' + `${$route.params.nombre.trim()}-${$route.params.apellido.trim()}`,
        query: { anio: Number(anio) },
      }"
    >
      <img id="cerrar" src="/cerrar.png" />
    </router-link>
    <!--close-->

    <aside>
      <div id="header">
        <div id="anuario">
          <router-link
            :to="{
              path: `/`,
              query: { anio: Number(anio) },
            }"
          >
            Anuario <br />
            {{ anio }}
          </router-link>
        </div>
      </div>

      <router-link
        :to="{
          path:
            '/alumno/' + `${$route.params.nombre.trim()}-${$route.params.apellido.trim()}`,
          query: { anio: Number(anio) },
        }"
      >
        <h1>{{ $route.params.nombre }} {{ $route.params.apellido }}</h1>
      </router-link>
      <p>{{ $route.params.key }}</p>
      <br />
      <p>
        {{ descripcion }}
      </p>
    </aside>

    <main>
      <div
        class="carousel"
        :class="{ 'initial-controls': mostrarControlesIniciales }"
        @mouseleave="mostrarControlesIniciales = false"
      >
        <div class="slides" ref="slidesRef">
          <div
            class="slide active"
            v-for="(imagen, index) in imagenesAsociadas"
            :key="index"
          >
            <!--video o img-->
            <span v-if="esVideo(imagen)">
              <!--VIDEO-->
              <video controls @loadedmetadata="adjustImageSize">
                <source :src="imagen" type="video/mp4" />
                Tu navegador no soporta el tag de video.
              </video>
              <!--VIDEO-->
            </span>
            <span v-else>
              <!-- :src="imagen" CAMBIAR SEGUIR -->
              <img :src="imagen" alt="slide image" ref="imageRef" />
            </span>
            <!--//video o img-->
          </div>
        </div>

        <!--controls-->
        <div class="controls">
          <div
            class="control next-slide"
            @click="() => changeSlide(false)"
          ></div>
          <div class="control prev-slide" @click="changeSlide"></div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, watch, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import { fetchData, getDataURL } from "../helpers/api";

const props = defineProps({
  anio: Number,
});
const anio = computed(() => props.anio);

const route = useRoute();
const nombre = route.params.nombre.trim();
const apellido = route.params.apellido.trim();
const alumnos = ref([]);
const alumno = ref(null);
const imagenesAsociadas = ref([]);
const nombreTp = computed(() => String(route.params.key ?? ""));
const descripcion = ref(""); //Cargando descripción
const mostrarControlesIniciales = ref(true);
const navegandoMateria = ref(false);
const direccionTransicionMateria = ref(0);

const slidesRef = ref(null);
const imageRef = ref(null);
const currentRef = ref(0);
const router = useRouter();

const esVideo = (url) => /\.(mp4|mov)$/i.test(url.trim());
const separarImagenes = (value) =>
  String(value ?? "")
    .split(/,\s*(?=imgs\/)/)
    .map((url) => url.trim())
    .filter(Boolean);

watch(
  () => route.params.key,
  (key) => {
    mostrarControlesIniciales.value = true;
    const direction = direccionTransicionMateria.value;
    direccionTransicionMateria.value = 0;
    if (alumno.value) cargarCarrusel(key, route.query.slide, direction);
  }
);

const changeSlide = (next = true) => {
  if (navegandoMateria.value) return;

  const slides = slidesRef.value;
  if (!slides) return;

  const slideElements = slides.querySelectorAll(".slide");
  const slideCount = slideElements.length;
  if (slideCount === 0) return;

  const slideWidth = 100; // Ancho de cada slide en porcentaje
  const currentIndex = Math.min(
    Math.max(Math.round(-currentRef.value / slideWidth), 0),
    slideCount - 1
  );
  const direction = next ? 1 : -1;
  const atBoundary = next
    ? currentIndex === slideCount - 1
    : currentIndex === 0;

  if (atBoundary && navegarMateria(direction)) return;

  const newIndex = (currentIndex + direction + slideCount) % slideCount;

  // Buscar todos los videos y pausarlos
  slides.querySelectorAll("video").forEach((video) => {
    video.pause();
  });

  slideElements.forEach((slide, index) => {
    slide.classList.toggle("active", index === newIndex);
  });

  currentRef.value = -newIndex * slideWidth;
  slides.style.left = `${currentRef.value}%`;

  adjustImageSize();
};

const adjustImageSize = () => {
  // Esperar a que el DOM se renderice completamente
  setTimeout(() => {
    const slides = slidesRef.value;
    if (!slides) return;

    const currentIndex = Math.round(-currentRef.value / 100);
    const currentSlide = slides.children[currentIndex];
    if (!currentSlide) return;

    const image = currentSlide.querySelector("img");
    const video = currentSlide.querySelector("video");
    //console.log(image);

    if (image) {
      const aspectRatio = image.naturalWidth / image.naturalHeight;

      //en realidad 16:9 / => 1.77777777778
      if (aspectRatio > 1.7) {
        image.style.height = "auto";
        image.style.width = "100%";
      } else {
        image.style.width = "auto";
        image.style.height = "100%";
      }
    }

    if (video) {
      const aspectRatio = video.videoWidth / video.videoHeight;
      if (!Number.isFinite(aspectRatio) || aspectRatio <= 0) return;

      if (aspectRatio > 1.7) {
        video.style.height = "auto";
        video.style.width = "100%";
      } else {
        video.style.width = "auto";
        video.style.height = "100%";
      }
    }
  }, 0);
};

const tpDescripcion = ref([
  //LabI - 1.2.3-
  {
    nombre: "Lab I - di:game",
    descripcion:
      "Diseño de juego de piezas combinables para lograr distintas tipologías compositivas mediante la exploración de materiales, soportes y niveles de complejidad, desplegando constantes y variables en las interacciones del sistema.",
  },
  {
    nombre: "Lab I - De la forma a la imagen",
    descripcion:
      "Diseño de pieza editorial con progresiones y gradientes abstractas y figurativas. Se define un sistema de lenguaje concreto de formas, colores, grafismos e imágenes mediante la exploración de grados de semejanza o familiaridad que ciertas configuraciones formales pueden tener respecto a universos temáticos.",
  },
  {
    nombre: "Lab I - di:haus",
    descripcion:
      "Proyecto inscrito en la lógica del “diseño de superficies” adaptativas a diferentes condiciones y soportes a través de un mismo sistema de elementos formales y cromáticos en el espacio. Supone una transformación de la manera en que se ve y entiende una volumetría o una espacialidad.",
  },
  {
    nombre: "Lab I - lenguaje",
    descripcion:
      "Experiencia exploratoria de técnicas manuales y digitales para el procesamiento y tratamiento de imágenes, con el fin de traducir material icónico a un nueva gramática visual construida a partir de diversos recursos gráficos, cromáticos y compositivos, poniendo en juego la noción de identidad y diferenciación.",
  },
  {
    nombre: "Lab I - lalalab",
    descripcion:
      "Proyecto centrado en la creación de elementos para una situación comunicacional concreta: el relanzamiento de un álbum en vinilo y su promoción. Se investigaron los códigos culturales y visuales alrededor de un género musical y se produjo un lenguaje visual para el desarrollo de un sistema de piezas con distintas funciones y contextos de uso.",
  },
  {
    nombre: "Lab I - OBJ:IMG",
    descripcion:
      "Representación de objetos a partir de una traducción estructural o sintética de una bidimensionalidad a una tridimensional mediante acciones constructivas primarias y la exploración de diferentes materialidades.",
  },
  {
    nombre: "Lab I - BI:TRI",
    descripcion:
      "  Experiencia introductoria a distintos sistemas de representación y su pasaje a un lenguaje de expresión, para la obtención de la mayor cantidad de visualidades posibles de un mismo objeto, la sistematización en reglas y códigos de un styling particular y la presentación de resultados en una pieza-panel de lectura simultánea.",
  },
  //LabII
  {
    nombre: "Lab II - Labzine",
    descripcion:
      "Fanzine asociado a una producción audiovisual que propone explorar las posibilidades de lo denotativo y lo connotativo en las relaciones de la tríada imagen-palabra-espacio gráfico de la página. El proyecto constituye una primera aproximación al diseño de la comunicación.",
  },
  {
    nombre: "Lab II - Expolab",
    descripcion:
      "Proyecto centrado en la producción de sentido para una situación comunicacional concreta: la exposición de objetos de distintos ámbitos de la cultura. A partir del recorte estratégico de un tema en particular, se seleccionaron recursos acordes para la proyectación de un sistema de piezas orientadas a un público específico.",
  },
  {
    nombre: "Lab II - Clips",
    descripcion:
      "Imágenes y palabras en movimiento junto con información sonora (ritmos, velocidades y timbres) se integran en piezas audiovisuales breves que trabajan los principios del motion design —el diseño de la forma en movimiento— para abordar las gramáticas elementales de lo cinético.",
  },
  {
    nombre: "Lab II - id:lab",
    descripcion:
      "Sistema de piezas editoriales impresas —y con funciones comunicacionales diferenciadas— centradas en el desarrollo de una identidad para un espacio donde públicos o consumidores específicos realizan prácticas y actividades concretas (librería, coleccionismo, gaming, crafts, etc.).",
  },
  {
    nombre: "Lab II - Visualizer",
    descripcion:
      "Registros de videos, imágenes y palabras en movimiento junto con información sonora (ritmos, velocidades y timbres) integrados en una pieza audiovisual que acompaña la circulación de un tema musical. Se trabajan los principios del motion design (el diseño de la forma en movimiento).",
  },
  {
    nombre: "Lab II - Línea de tiempo",
    descripcion:
      "Práctica integradora de fundamentos y metodologías propios del ámbito del diseño de información. Se trabaja en cómo la comprensión de datos en torno a un evento histórico puede interpretarse y comunicarse de maneras diferentes, de acuerdo a distintas matrices de organización y visualización.",
  },
  {
    nombre: "Lab II - info:lab",
    descripcion:
      "Exploración de narrativas informativas construidas en torno a un hito sociocultural complejo y trabajadas sobre dos medios/soportes: un display tridimensional y una pieza audiovisual.",
  },
  {
    nombre: "Lab II - movie:lab",
    descripcion:
      "  Sistema de piezas editoriales impresas y audiovisuales —con funciones comunicacionales diferenciadas— centradas en el desarrollo de una identidad para un ciclo de cine.",
  },

  //LabIII
  {
    nombre: "Lab III - Semántica móvil",
    descripcion:
      "Diseño de un móvil a partir del análisis del código semántico de un diseñador icónico contemporáneo: Marianne Brandt, Ettore Sottsass, Francisco Gómez Paz, Ronan y Erwan Bouroullec, Karim Rashid, Matali Crasset, Zaha Hadid, Humberto y Fernando Campana.",
  },
  {
    nombre: "Lab III - Diseño al cubo",
    descripcion:
      "Diseño de un cubo que emita luz y resuelva tres categorías funcionales (encendido, agarre, apoyo o anclaje) cumpliendo con las exigencias y las necesidades del contexto asignado (playa, jardín o avión).",
  },
  {
    nombre: "Lab III - Juego de construcción",
    descripcion:
      "Diseño de un juego de construcción a partir del análisis e interpretación de soluciones presentes en la naturaleza: estructuras, tramas, módulos y vínculos.",
  },
  {
    nombre: "Lab III - Sumale una D",
    descripcion:
      "A partir del diseño y la maquetación de una composición en tres dimensiones basada en otra 2D realizada en el Lab I, se definió, en una segunda etapa, una acción que inicia un movimiento —como soplar, tirar, empujar, etc.— y una reacción a este lograda mediante un mecanismo simple.",
  },
  {
    nombre: "Lab III - Proyector cubo",
    descripcion:
      "Diseño de un proyector portátil bluetooth que resuelve cuatro categorías funcionales (encendido, agarre, apoyo y difusión de sonido) y cumple con las exigencias y necesidades de un contexto asignado (náutico, playa y camping).",
  },
  {
    nombre: "Lab III - Biojuego",
    descripcion:
      "Diseño de un juego de construcción a partir del análisis y la interpretación de soluciones presentes en la naturaleza, como estructuras, tramas, módulos y vínculos.",
  },

  
  //LabIV
  {
    nombre: "Lab IV - Alimentos autoprocesados",
    descripcion:
      "Diseño de un producto que, sin uso de electricidad, procese algún alimento y facilite la autoproducción en el hogar para reemplazar el consumo de ultraprocesados.",
  },
  {
    nombre: "Lab IV - Equipamiento para espacios culturales",
    descripcion:
      "Diseño de un sistema de equipamiento para un espacio cultural tomando en cuenta los siguientes elementos: una superficie de descanso, un soporte expositivo y un soporte de comunicación.",
  },
  {
    nombre: "Lab IV - Juego de construcción",
    descripcion:
      "Diseño de un juego de construcción a partir del análisis e interpretación de soluciones presentes en la naturaleza (estructuras, tramas, módulos y vínculos).",
  },
  {
    nombre: "Lab IV - Parasite",
    descripcion:
      "Diseño para la fabricación con impresión 3D de un accesorio que permita ampliar, mejorar o resignificar la usabilidad de un producto ya existente y presente en la universidad.",
  },
  {
    nombre: "Lab IV - Refill",
    descripcion:
      "Diseño de un producto personal reutilizable para usuarios que compran a granel alimentos secos en dietéticas, productos de limpieza en almacenes, alimentos para mascotas en veterinarias y helado en heladerías.",
  },
  {
    nombre: "Lab IV - Juego urbano",
    descripcion:
      "Diseño de un juego de construcción —de implantación fija y de uso público para exteriores y usuarios de un lugar específico del AMBA que definió cada equipo— a partir del análisis y la interpretación de soluciones presentes en la naturaleza (estructuras, tramas, módulos y vínculos).",
  },
  {
    nombre: "Lab IV - IArtefacto",
    descripcion:
      "Diseño de dispositivos wearables que funcionan como interfaz para que las personas puedan interactuar con la inteligencia artificial por fuera del teléfono, imaginando un futuro donde existen objetos diseñados específicamente para este uso.",
  },
  {
    nombre: "Lab IV - Equipamiento urbano",
    descripcion:
      "Diseño de equipamiento urbano de uso público para un territorio específico del AMBA definido por cada grupo de estudiantes, a partir de hallazgos o insights surgidos de la observación en campo.",
  },
  //LabV
  {
    nombre: "Lab V - Fanpage",
    descripcion:
      "Diseño y edición de una pieza gráfica a partir de la mirada propia sobre un artista con dos instancias de lectura: un recorrido secuencial de revista y un póster de impacto.",
  },
  {
    nombre: "Lab V - Contar historias",
    descripcion:
      "Desarrollo de una narrativa web interactiva con temática libre y desde una perspectiva propia, profundizando en su complejidad y su conexión emocional.",
  },
  {
    nombre: "Lab V - Reserva natural",
    descripcion:
      "Diseño de experiencia informativa para la Reserva Ecológica de Costanera Sur que proponga conectar con el lugar desde una perspectiva sensible con el entorno y la naturaleza.",
  },
  {
    nombre: "Lab V - Experiencia informativa",
    descripcion:
      "Diseño de experiencia informativa para el Centro Cultural Recoleta con el propósito de potenciar la experiencia de los visitantes mediante la conexión con el lugar y comprender su valor.",
  },
  {
    nombre: "Lab V - Diseño para el espacio público",
    descripcion:
      "Diseño de experiencia informativa para el Museo de los Inmigrantes con el propósito de potenciar la experiencia de los visitantes y conectar con la temática y comprender su valor.",
  },
  {
    nombre: "Lab V - Construir sentido",
    descripcion:
      "Desarrollo de una narrativa web interactiva sobre un artista. Desde una perspectiva personal, se profundiza en su complejidad y en la conexión emocional.",
  },

  //LabVI -  De Marziani
  {
    nombre: "Lab VI - De Marziani - Entorno virtual",
    descripcion:
      "Diseño de entorno audiovisual de realidad virtual.",
  },
  {
    nombre: "Lab VI - De Marziani - Entornos lumínicos",
    descripcion:
      "Diseño de experiencia lumínica y sonora inmersiva que aborda dimensiones espaciales y temporales e incorpora la figura del visitante en el desarrollo experiencial. Se emplea la técnica de pixel mapping para controlar el comportamiento de las luces, programando escenas de forma visual e intuitiva.",
  },
  {
    nombre: "Lab VI - De Marziani - Entorno audiovisual",
    descripcion:
      "Diseño de pieza audiovisual inmersiva, de carácter abstracto y sensorial, para ser reproducida en una sala de imagen digital.",
  },
  {
    nombre: "Lab VI - De Marziani - Entorno sonoro",
    descripcion:
      "Diseño de un entorno sonoro espacializado mediante la recolección y procesamiento de muestras de sonidos a partir del ejercicio de una escucha atenta. Se utilizan técnicas de espacialización Ambisonics, estándar en la industria de videojuegos y sistemas de audio inmersivos.",
  },
  {
    nombre: "Lab VI - De Marziani - Experiencia inmersiva interactiva",
    descripcion:
      "Diseño de experiencia inmersiva e interactiva a partir de una temática libre, utilizando sonido, luz y video controlados por el visitante, desplegando información en una sala de exhibición.",
  },
  {
    nombre: "Lab VI - De Marziani - Experiencia inmersiva",
    descripcion:
      "Diseño de experiencia inmersiva e interactiva a partir de una temática libre, utilizando sonido, luz y video controlados por el visitante, desplegando información en una sala de exhibición.",
  },
  {
    nombre: "Lab VI - De Marziani - Experiencia sonoro",
    descripcion:
      "Diseño de un entorno sonoro espacializado mediante la recolección y procesamiento de muestras de sonidos a partir del ejercicio de una escucha atenta. Se utilizan técnicas de espacialización Ambisonics, estándar en la industria de videojuegos y sistemas de audio inmersivos.",
  },
  {
    nombre: "Lab VI - De Marziani - Experiencia audiovisual",
    descripcion:
      "Diseño de experiencia audiovisual inmersiva a partir de una temática libre. De carácter abstracto y sensorial, está pensada para reproducirse en el sistema inmersivo de audio y video del MediaLab.",
  },

  //LabVI -  Berrecil
  {
    nombre: "Lab VI - Becerril - Diseño de videojuego de arcade",
    descripcion:
      "Desarrollo en equipo de un videojuego de arcade 100% finalizado y jugable para explorar el diseño de mecánicas y narrativas específicas de los videojuegos e interiorizar la práctica del prototipado, la iteración y el testeo como herramientas fundamentales en el proceso creativo.",
  },
  {
    nombre: "Lab VI - Becerril - Juego de mesa original",
    descripcion:
      "Concepción (de la idea y de la mecánica central), desarrollo (de prototipos; iteración y testeo), contextualización de mecánicas (temáticas y arte), exploración de componentes y materiales de producción, balance de mecánicas, desarrollo de libro de reglas y producción final (diseño gráfico, packaging y materialidad) de un juego de mesa original.",
  },
  //LabVII
  {
    nombre: "Lab VII - De Marziani - Video mapping",
    descripcion:
      "Realización de un video mapping para la presentación de un dispositivo tecnológico utilizando un set de elementos y superficies propuestos e incorporando diseño sonoro.",
  },
  {
    nombre: "Lab VII - De Marziani - Espacio interactivo",
    descripcion:
      "Diseño y desarrollo de un espacio multimedia interactivo que integre tecnologías para comunicar información de forma innovadora y efectiva (uso de técnicas de proyección de video, mapping, iluminación, sonido multicanal y toma de decisiones en relación con las instancias de interacción) para potenciar la experiencia del visitante.",
  },

  //Lab VI y VII 
  {
    nombre: "Lab VI y VII - Juego de mesa original",
    descripcion:
      "Concepción (de la idea y de la mecánica central), desarrollo (de prototipos; iteración y testeo), contextualización de mecánicas (temáticas y arte), exploración de componentes y materiales de producción, balance de mecánicas, desarrollo de libro de reglas y producción final (diseño gráfico, packaging y materialidad) de un juego de mesa original.",
  },
  {
    nombre: "Lab VI y VII - Diseño de videojuego de arcade",
    descripcion:
      "Desarrollo en equipo de un videojuego de arcade 100 % finalizado y jugable para explorar el diseño de mecánicas y narrativas específicas de los videojuegos e interiorizar la práctica del prototipado, la iteración y el testeo como herramientas fundamentales en el proceso creativo.",
  },
  //LabVIII
  {
    nombre: "Lab VIII - Proyecto final de Carrera. Working in Progress",
    descripcion:
      "Proyecto-tesis nacida de una matriz de temas, enfoques y problemas que estructura las distintas investigaciones proyectuales que permiten avanzar en el tipo de outputs a desarrollar, las herramientas materiales y tecnológicas necesarias, los lenguajes y modelos organizativos y los prototipos para la verificación de las propuestas y las resoluciones.",
  },
  {
    nombre: "Lab VIII - Fase 1. Visualización de procesos previos",
    descripcion:
      "Objeto gráfico que, con una lectura no secuencial, múltiples puntos de entrada, capas de información, contenidos, datos y diversos niveles de codificación, permita evaluar información capaz de ofrecer oportunidades de optimización del proceso de diseño.",
  },
  {
    nombre: "Lab VIII - Fase 2. Proyecto y campo temático",
    descripcion:
      "Definición del campo temático y ámbito de trabajo del proyecto. Se establece la relación entre la necesidad identificada y las acciones de diseño propuestas y se analizan los contextos, los destinatarios, los objetivos, las escalas de intervención, el impacto, los antecedentes y las interacciones proyectuales entre distintos ámbitos del diseño.",
  },
  {
    nombre: "Lab VIII - Brief",
    descripcion:
      "Cierre de la primera etapa de trabajo, con la definición de las problemáticas, los usuarios, los actores, el contexto, las necesidades, los objetivos, el alcance y la proyección: enunciados que pondrán en marcha procesos de diseño. Se ejemplifican y representan gráficamente tales acciones describiendo el enfoque y anticipando su materialización.",
  },
  {
    nombre: "Lab VIII - Fase 3. Planteo general y analítico del proyecto",
    descripcion:
      "Entrega de medio término articulada en cuatro outputs: la descripción del proyecto (antecedentes, investigación); la visualización y organización de su totalidad, de sus componentes y de sus relaciones internas y externas; la representación de sus componentes y la presentación de las diferentes propuestas en cuanto que acciones de diseño adoptadas.",
  },
  {
    nombre: "Lab VIII - Fase 4. Detalle de componentes y recursos",
    descripcion:
      "Profundización en el desarrollo, las relaciones y las jerarquías de los diferentes componentes del proyecto en su totalidad, desde la verificación de su funcionamiento conceptual y práctico hasta aspectos relacionados con los modos de diseño adoptados, la elección de la materialidad posible y las posibles estrategias de comunicación.",
  },

  //LabVIII - 2025
  {
    nombre: "Lab VIII - Visualización de procesos previos",
    descripcion:
      "Objeto gráfico que, con una lectura no secuencial, múltiples puntos de entrada, capas de contenidos y datos, y diversos niveles de codificación, permita evaluar y evidenciar las relaciones entre sus partes y la forma total adoptada, para obtener un panorama integral del proceso proyectual y, así, optimizar el proceso de diseño.",
  },
  {
    nombre: "Lab VIII - Investigación de proyecto y campo temático",
    descripcion:
      "Detección de temas o enfoques y recortes de las zonas asignadas para la comprensión de necesidades, intenciones y contextos. Mediante la formulación de preguntas y objetivos, se establece la relación entre la necesidad identificada y las acciones de diseño propuestas, junto con las escalas de intervención, el impacto y los antecedentes.",
  },
  {
    nombre: "Lab VIII - Planteo general y analítico del proyecto",
    descripcion:
      "Entrega de medio término articulada en cuatro outputs: la descripción del proyecto (antecedentes, investigación); la visualización y organización de su totalidad, de sus componentes y de sus relaciones internas y externas; la representación de sus componentes y la presentación de las diferentes propuestas en cuanto que acciones de diseño adoptadas.",
  },
  {
    nombre: "Lab VIII - Detalle de componentes y recursos",
    descripcion:
      "Profundización en el desarrollo, las relaciones y las jerarquías de los diferentes componentes del proyecto en su totalidad, desde la verificación de su funcionamiento conceptual y práctico hasta aspectos relacionados con los modos de diseño adoptados, la elección de la materialidad posible y las posibles estrategias de comunicación.",
  },
  {
    nombre: "Lab VIII - Definición y presentación de proyecto",
    descripcion:
      "Evidencia de la propuesta, las acciones y los modos de diseño, así como del funcionamiento, la pertinencia y el potencial de aplicación del sistema diseñado. Diseño de la narrativa total y definición de los medios de comunicación y materialización del proyecto (piezas gráficas, modelos tridimensionales, presentaciones digitales y exposición oral).",
  },

  //DGC
  {
    nombre: "DGC -  Fanzine",
    descripcion:
      "La identidad como edición. Publicación impresa de carácter libre realizada a partir del concepto de edición. Identidad de una subcolección confeccionada a partir de la Colección de Diseño del Museo de Arte Moderno de Buenos Aires.",
  },
  {
    nombre: "DGC - Brand Book",
    descripcion:
      "Diseño integral de una exhibición. Manual de marca y aplicaciones de la identidad de una exhibición imaginada para el Museo de Arte Moderno de Buenos Aires, con los lineamientos de las piezas impresas, digitales y espaciales para conformar el diseño integral de un sistema de identidad.",
  },
  {
    nombre: "DGC - Video-Teaser",
    descripcion:
      "Identidad en un leguaje contemporáneo. Presentación animada o teaser del proyecto de identidad para una exhibición basada en la Colección de Diseño del Museo de Arte Moderno de Buenos Aires. En el video se reinterpretan conceptos vistos desde diferentes perspectivas.",
  },

  // POD
  {
    nombre: "POD - Araujo - Líneas aleatorias",
    descripcion:
      "Composición visual aleatoria usando figuras elementales. Randomización de variables tales como el color, el grosor, la longitud y la opacidad.",
  },
  {
    nombre: "POD - Araujo - Generador de tramas iterativas",
    descripcion:
      "Creación de un programa que genere una composición textural tipo empapelado o tela. Los patrones, geométricos u orgánicos, que conforman la trama están diseñados para que puedan ser usados infinitamente.",
  },
  {
    nombre: "POD - Araujo - Interactivo audiovisual",
    descripcion:
      "Desarrollo de un interactivo que genera una salida visual, en tiempo real, a partir de los datos de un audio. El fin es la creación de un “instrumento audiovisual” que permita al usuario ejecutar efectos visuales a partir de la interacción con el teclado.",
  },
  {
    nombre: "POD - Araujo - Tipografia interactiva",
    descripcion:
      "Diseño de un nuevo alfabeto tipográfico expresivo en p5.js y desarrollo de un interactivo que permite al usuario verlo completo en distintas variantes de tamaños, filtros, colores, deformaciones, movimiento, composición de palabras, etc.",
  },
  {
    nombre: "POD - Araujo - Proyecto final",
    descripcion:
      "Programación de interactivo basado en temas como videojuegos, visualización de datos, IA o aplicaciones interactivas. Se integran los conceptos de programación aprendidos y la investigación de herramientas para alcanzar el objetivo planteado por el equipo.",
  },
  {
    nombre: "POD - Zárate - Generador de tramas",
    descripcion:
      "Creación de un programa que genere una composición textural tipo empapelado o tela. Los patrones, geométricos u orgánicos, que conforman la trama están diseñados para que puedan ser usados infinitamente.",
  },
  {
    nombre: "POD - Zárate - Canción con visualización iterativa",
    descripcion:
      "Desarrollo de un patrón abstracto que refleja la estructura de una canción usando valores de escala de grises o componentes RGB (incluidas transparencias).",
  },
  {
    nombre: "POD - Prof. Zárate - Instrumento sinestésico",
    descripcion:
      "Creación de un instrumento sinestésico audiovisual con una salida simultánea de imágenes y sonidos. La interacción del usuario con la computadora a través del teclado (o el mouse) genera una respuesta visual o sonora.",
  },
  {
    nombre: "POD - Fairbairn - Líneas aleatorias",
    descripcion:
      "Composición visual aleatoria a pantalla completa usando, como figuras elementales, solamente líneas.",
  },
  {
    nombre: "POD - Fairbairn - Generador de tramas",
    descripcion:
      "Creación de un programa que genera una composición textural tipo empapelado o tela. Los patrones, geométricos u orgánicos, que conforman la trama están diseñados para que puedan ser usados infinitamente.",
  },
  {
    nombre: "POD - Fairbairn - Visualización de datos",
    descripcion:
      "Programación de representación de datos en un archivo JSON sobre un tema específico buscando ir más allá de la sola presentación de datos matemáticos en gráficos.",
  },
  {
    nombre: "POD - Fairbairn - Instalación audiovisual interactiva",
    descripcion:
      "Creación de una instalación interactiva audiovisual para informar y concientizar sobre los Objetivos de Desarrollo Sostenible de las Naciones Unidas.",
  },
  {
    nombre: "POD - Torres - Space Invaders",
    descripcion:
      "Dibujo con p5.js de uno de los alienígenas del videojuego Space Invaders (1978), del diseñador Toshihiro Nishikado.",
  },
  {
    nombre: "POD - Torres - Líneas aleatorias",
    descripcion:
      "Composición visual aleatoria a pantalla completa usando, como figuras elementales, solamente líneas.",
  },
  {
    nombre: "POD - Torres - Generador de tramas",
    descripcion:
      "Creación de un programa que genera una composición textural tipo empapelado o tela. Los patrones, geométricos u orgánicos, que conforman la trama están diseñados para que puedan ser usados infinitamente.",
  },
  {
    nombre: "POD - Torres - Visualización de datos",
    descripcion:
      "Programación de representación de datos en un archivo JSON sobre un tema específico buscando ir más allá de la sola presentación de datos matemáticos en gráficos.",
  },
  {
    nombre: "POD - Torres - Instalación audiovisual interactiva",
    descripcion:
      "Creación de una instalación interactiva audiovisual para informar y concientizar sobre los Objetivos de Desarrollo Sostenible de las Naciones Unidas.",
  },

  // VI
  {
    nombre: "VI - Gráfica instructiva",
    descripcion:
      "Desarrollo de un instructivo que sintetice el paso a paso para para la realización de una tarea, una acción o un proceso.",
  },
  {
    nombre: "VI - Gráfica estadística",
    descripcion:
      "Visualización de información estadística a partir del análisis de una base de datos y entrecruzando diferentes categorías.",
  },
  {
    nombre: "VI - Gráfica estadística e interactiva",
    descripcion:
      "Representación didáctica una estructura, un fenómeno o un proceso para diferentes plataformas.",
  },
  {
    nombre: "VI - Gráfica descriptiva estática e interactiva",
    descripcion:
      "Representación didáctica de una estructura, un fenómeno o un proceso para diferentes plataformas.",
  },
  {
    nombre: "VI - Gráfica esquemática",
    descripcion:
      "Desarrollo de un gráfico que estructura y comunica información de manera clara y efectiva a través del uso de líneas de tiempo, organigramas, esquemas de red, diagramas de flujo, mapas conceptuales, gráficos estadísticos, esquemas espaciales y mapas.",
  },

  // FabLab
  {
    nombre: "FabLab -  Introducción a la maquetería y el prototipado ",
    descripcion:
      "Realización de maqueta funcional de luminaria diseñada a partir de rasgos morfológicos y constructivos estudiados en distintas sillas y modelada en 3D mediante Rhinoceros.",
  },
  {
    nombre: "FabLab - Manifestaciones alienígenas",
    descripcion:
      "Representación fotorrealista, creada con herramientas de renderizado e inteligencia artificial, de un patrón generado con Grasshoper —plug-in de diseño computacional y paramétrico para Rhinoceros 3D— a partir del mensaje de una civilización extraterrestre aún sin descifrar.",
  },
  {
    nombre: "FabLab - Laberinto electrónico",
    descripcion:
      "Diseño y fabricación de un laberinto de mesa con piezas previamente modeladas en 3D y movimiento generado por motores y controlado por mandos analógicos, todo conectado mediante una placa controladora Arduino.",
  },
  {
    nombre: "FabLab - Luz y forma",
    descripcion:
      "Diseño de luminarias y realización de maquetas funcionales a partir de diferentes tipologías formales asignadas por los docentes, con el objetivo de experimentar distintos métodos de transformación de materiales y técnicas de maquetería.",
  },
  {
    nombre: "FabLab - Las ciudades invisibles",
    descripcion:
      "Diseño de un objeto que —inspirado en los escritos de Italo Calvino sobre ciudades imaginarias y materializado mediante la combinando de herramientas de fabricación digital y componentes de electrónica— permite a una esfera realizar un recorrido de un punto A a un punto B.",
  },
  {
    nombre: "FabLab - Diseño ciberciruja",
    descripcion:
      "Exploración de la relación entre forma y función a partir de componentes electrónicos en desuso. Diseño de dispositivos ficticios con funciones inventadas y desarrollo de carcasas coherentes mediante herramientas de modelado SubD.",
  },
  {
    nombre: "FabLab - Diseño de accesorio ocular",
    descripcion:
      "Diseño y prototipado de un accesorio inspirado en producciones audiovisuales (películas, series o videoclips), tomando sus rasgos formales y adaptándolos a un objeto de uso o integrado en la narrativa elegida. El objetivo fue poner en práctica herramientas de modelado digital y técnicas de impresión 3D.",
  },
]);

const obtenerDescripcion = (nombreMateria) => {
  setTimeout(() => {
    const nombreDescripcion = nombreMateria.startsWith("Lab VI y VII Juegos -")
      ? "Lab VI y VII - Juego de mesa original"
      : nombreMateria;
    const materiaEncontrada = tpDescripcion.value.find(
      (materia) => materia.nombre === nombreDescripcion
    );
    descripcion.value = materiaEncontrada?.descripcion ?? "";
  }, 1000);
};

let timeoutTransicion = 0;

const cargarCarrusel = (key, requestedSlide = 0, direction = 0) => {
  const nombreMateria = String(key ?? "").trim();
  const value = alumno.value?.[nombreMateria];
  imagenesAsociadas.value = separarImagenes(value);

  const requestedIndex = Number.parseInt(requestedSlide, 10);
  const initialSlide = Number.isInteger(requestedIndex)
    ? Math.min(Math.max(requestedIndex, 0), imagenesAsociadas.value.length - 1)
    : 0;
  currentRef.value = -initialSlide * 100;
  obtenerDescripcion(nombreMateria);

  nextTick(() => {
    const slides = slidesRef.value;
    if (!slides) {
      navegandoMateria.value = false;
      return;
    }

    slides.querySelectorAll(".slide").forEach((slide, index) => {
      slide.classList.toggle("active", index === initialSlide);
    });

    const targetLeft = currentRef.value;
    if (direction !== 0) {
      const liberarNavegacion = (event) => {
        if (event && (event.target !== slides || event.propertyName !== "left")) {
          return;
        }
        slides.removeEventListener("transitionend", liberarNavegacion);
        clearTimeout(timeoutTransicion);
        navegandoMateria.value = false;
      };

      slides.style.transition = "none";
      slides.style.left = `${targetLeft + direction * 100}%`;
      void slides.offsetWidth;
      slides.addEventListener("transitionend", liberarNavegacion);
      requestAnimationFrame(() => {
        if (slidesRef.value !== slides) return;
        slides.style.transition = "";
        slides.style.left = `${targetLeft}%`;
      });
      clearTimeout(timeoutTransicion);
      timeoutTransicion = window.setTimeout(() => {
        slides.removeEventListener("transitionend", liberarNavegacion);
        navegandoMateria.value = false;
      }, 1100);
    } else {
      slides.style.transition = "";
      slides.style.left = `${targetLeft}%`;
      navegandoMateria.value = false;
    }

    adjustImageSize();
  });
};

const navegarMateria = (direction) => {
  if (navegandoMateria.value || !alumno.value) return false;

  const materias = Object.entries(alumno.value)
    .filter(
      ([, value]) =>
        typeof value === "string" && value.includes(`imgs/${anio.value}/`)
    )
    .map(([key]) => key.trim());

  if (materias.length <= 1) return false;

  const currentIndex = materias.indexOf(nombreTp.value.trim());
  if (currentIndex === -1) return false;

  const nextIndex = (currentIndex + direction + materias.length) % materias.length;
  const nextKey = materias[nextIndex];
  const nextSlide =
    direction < 0
      ? Math.max(0, separarImagenes(alumno.value[nextKey]).length - 1)
      : 0;

  slidesRef.value?.querySelectorAll("video").forEach((video) => video.pause());
  navegandoMateria.value = true;
  direccionTransicionMateria.value = direction;
  router
    .push({
      name: "AlumnoTp",
      params: { nombre, apellido, key: nextKey },
      query: { anio: anio.value, slide: nextSlide },
    })
    .catch(() => {
      navegandoMateria.value = false;
      direccionTransicionMateria.value = 0;
    });

  return true;
};

onMounted(async () => {
  const jsonData = await fetchData(props.anio);
  if (jsonData) {
    alumnos.value = jsonData;
    alumno.value = alumnos.value.find(
      (alumno) =>
        alumno.Nombre.trim().toLowerCase() === nombre.toLowerCase() &&
        alumno.Apellido.trim().toLowerCase() === apellido.toLowerCase()
    );
  }

  if (alumno.value) {
    // Limpia las claves del objeto alumno
    Object.keys(alumno.value).forEach((key) => {
      const trimmedKey = key.trim();
      if (key !== trimmedKey) {
        alumno.value[trimmedKey] = alumno.value[key];
        delete alumno.value[key];
      }
    });

  }
  cargarCarrusel(nombreTp.value, route.query.slide);
});
</script>

<style scoped lang="scss">
.bg-dark {
  background: #000;
  color: #fff;
  padding: 0 !important;
  height: 100%;
  overflow: hidden;
}

.container {
  display: flex;

  aside {
    padding: 2vw;
    border-right: 2px solid #000;
    height: 100vh;
    width: 26vw;

    #header {
      //margin-bottom: 16px;

      #anuario {
        line-height: 1;
        font-size: 2rem;
        margin-bottom: 70px;

        &:hover {
          text-decoration: underline;
          text-underline-offset: 3px;
          text-decoration-thickness: 2px;
        }
      }
    }

    h1 {
      font-size: 2rem;
      line-height: 1;
      text-transform: capitalize;
      //margin-bottom: 20px;

      &:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
        text-decoration-thickness: 2px;
      }
    }

    p {
      margin-bottom: 0;
      font-size: 2rem;
      line-height: 1;
    }
  }

  main {
    width: 74vw;
  }
}

//CARROUSEL
#cerrar {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
  &:hover {
    opacity: 0.5;
  }
}
.carousel {
  // width: 74vw;
  width: 100%;
  height: 100vh;
  border-radius: 3px;
  overflow: hidden;
  position: relative;
  box-shadow: 0 3px 6px rgba(0, 0, 0, 0.2);

  &:hover .controls {
    opacity: 1;
  }

  &.initial-controls .controls {
    opacity: 1;
  }

  .controls {
    opacity: 0;
    display: flex;
    position: absolute;
    top: 50%;
    left: 0;
    justify-content: space-between;
    width: 100%;
    z-index: 99999;
    transition: all ease 0.5s;

    .control {
      margin: 0 5px;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 282px;
      height: 197px;
      background-color: rgba(255, 255, 255, 0.7);
      opacity: 0.5;
      transition: ease 0.3s;
      cursor: pointer;
      background-size: 100% auto;

      &.prev-slide {
        background: url(/flecha-der.png) no-repeat;
      }

      &.next-slide {
        background: url(/flecha-izq.png) no-repeat;
      }
      &:hover {
        opacity: 1;
      }
    }
  }

  .slides {
    position: absolute;
    top: 50%;
    left: 0;
    transform: translateY(-50%);
    display: flex;
    width: 100%;
    transition: 1s ease-in-out all;

    .slide {
      min-width: 74vw;
      width: 100%;
      height: 100vh;
      text-align: center;
      // display: flex;
      display: inline-flex;
      // align-items: center;
      justify-content: center;
      overflow: hidden;
      opacity: 0;
      transition: opacity 0.3s;

      &.active {
        opacity: 1;
      }
      img,
      video {
        width: auto;
        height: auto;
        max-width: 100%;
        max-height: 100%;
        //chequear este centrado
        position: relative;
        top: 50%;
        transform: translateY(-50%);
        -webkit-transform: translateY(-50%);
        object-fit: contain;
      }
    }
  }
}
</style>
Diseño de experiencia lumíni
