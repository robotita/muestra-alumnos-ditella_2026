<template>
  <div id="visualizador">
    <div class="slidecontainer">
      <input
        type="range"
        min="16"
        max="100"
        v-model.number="sliderValue"
        class="slider"
        id="myRange"
      />
    </div>

    <div id="showimg" @click="mostrarImagenes" :class="{ active: !mostrarImg }">
      <svg viewBox="0 0 100 80" width="40" height="40">
        <rect width="100" height="20"></rect>
        <rect y="30" width="100" height="20"></rect>
        <rect y="60" width="100" height="20"></rect>
      </svg>
    </div>

    <div id="showlist" @click="mostrarImagenes" :class="{ active: mostrarImg }">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="40"
        height="40"
        viewBox="0 0 512 512"
        id="IconChangeColor"
      >
        <title>ionicons-v5-i</title>
        <path
          d="M240,240H32V32H240Z"
          id="mainIconPathAttribute"
          stroke-width="0"
          stroke="#ff0000"
        ></path>
        <path
          d="M480,240H272V32H480Z"
          id="mainIconPathAttribute"
          stroke="#ff0000"
        ></path>
        <path
          d="M240,480H32V272H240Z"
          id="mainIconPathAttribute"
          stroke="#ff0000"
        ></path>
        <path
          d="M480,480H272V272H480Z"
          id="mainIconPathAttribute"
          stroke="#ff0000"
        ></path>
      </svg>
    </div>
  </div>

  <div
    id="contenedorListado"
    ref="scrollDivThumbs"
    :class="{ 'showing-images': mostrarImg }"
    @wheel="handleScroll"
  >
    <ul id="alumnos" ref="scrollDivNombres">
      <li
        v-for="alumno in filteredAlumnos"
        :key="alumno.DNI || `${alumno.Apellido}-${alumno.Nombre}`"
        :style="{
          fontSize: `${sliderValue}px`,
          width: `${sliderValue * 0.6}vw`,
        }"
      >
        <router-link
          :to="{
            path: `/alumno/${alumno.Nombre.trim().toLowerCase()}-${alumno.Apellido.trim().toLowerCase()}`,
            query: { anio: Number(anio) },
          }"
        >
          <small>{{ alumno.Nombre }} {{ alumno.Apellido }} </small>

          <template v-if="mostrarImg">
            <div
              class="thumbnail-frame"
              :class="{ 'video-frame': materia.isVideo }"
              v-for="materia in alumno.materiasVisibles"
              :key="materia.nombre"
              :style="{
                height: `${sliderValue * 3}px`,
                width: materia.isVideo ? `${sliderValue * 4}px` : undefined,
              }"
            >
              <svg v-if="materia.isVideo" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="44" />
                <path d="M42 30 70 50 42 70Z" />
              </svg>
              <img
                v-else
                v-lazy-image="materia.url"
                height="100"
                :style="{ height: `${sliderValue * 3}px` }"
                :alt="`Trabajo de ${alumno.Nombre} ${alumno.Apellido}`"
                decoding="async"
                fetchpriority="low"
                @load="alCargarImagen"
              />
            </div>
          </template>
        </router-link>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed, ref, watch, nextTick, onBeforeUnmount, onMounted } from "vue";
import { fetchData } from "../helpers/api";

const props = defineProps({
  query: String,
  materiaSeleccionada: String,
  anio: Number,
});

const anio = computed(() => props.anio);
const alumnos = ref([]);
const sliderValue = ref(40);
const mostrarImg = ref(false);
const materiaSeleccionadaNormalizada = computed(() =>
  props.materiaSeleccionada?.toLocaleLowerCase() ?? null
);
let solicitudActual = 0;

const getMateriasConImagenes = (alumno) =>
  Object.entries(alumno)
    .filter(
      ([materia, valor]) =>
        /^(Lab|DGC|POD|VI|FabLab)/.test(materia) &&
        typeof valor === "string" &&
        valor.length > 0
    )
    .map(([nombre, valor]) => {
      const url = valor.split(/,\s*(?=imgs\/)/, 1)[0].trim();
      const isVideo = /\.(mov|mp4)$/i.test(url);

      return {
        nombre,
        nombreNormalizado: nombre.toLocaleLowerCase(),
        url: isVideo ? "video.png" : url,
        isVideo,
      };
    });

const loadData = async () => {
  const solicitud = ++solicitudActual;
  const jsonData = await fetchData(props.anio);
  if (solicitud !== solicitudActual) return;

  if (Array.isArray(jsonData)) {
    alumnos.value = jsonData
      .map((alumno) => ({
        ...alumno,
        materias: getMateriasConImagenes(alumno),
        nombreNormalizado: `${alumno.Nombre} ${alumno.Apellido}`.toLocaleLowerCase(),
        apellidoNormalizado: alumno.Apellido.toLocaleLowerCase(),
      }))
      .sort((a, b) =>
        a.apellidoNormalizado.localeCompare(b.apellidoNormalizado)
      );
  } else {
    alumnos.value = [];
  }
};

watch(() => props.anio, loadData, { immediate: true });

let frameAjuste = 0;

watch(sliderValue, () => {
  cancelAnimationFrame(frameAjuste);
  frameAjuste = requestAnimationFrame(() => {
    ajustarAnchoDiv();
    frameAjuste = 0;
  });
});

let lazyImageObserver;

const observeLazyImage = (el, src) => {
  lazyImageObserver?.unobserve(el);
  el.parentElement?.classList.remove("loaded");
  el.removeAttribute("src");
  el.dataset.lazySrc = src;

  const root = el.closest("#contenedorListado");
  if (!root || typeof IntersectionObserver === "undefined") {
    el.src = src;
    return;
  }

  if (!lazyImageObserver) {
    lazyImageObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const image = entry.target;
            image.src = image.dataset.lazySrc;
            observer.unobserve(image);
          }
        });
      },
      { root, rootMargin: "300px 300px" }
    );
  }

  lazyImageObserver.observe(el);
};

const alCargarImagen = (event) => {
  event.currentTarget.parentElement?.classList.add("loaded");
  requestAnimationFrame(ajustarAnchoDiv);
};

const vLazyImage = {
  mounted(el, binding) {
    observeLazyImage(el, binding.value);
  },
  updated(el, binding) {
    if (binding.value !== binding.oldValue) {
      observeLazyImage(el, binding.value);
    }
  },
  unmounted(el) {
    lazyImageObserver?.unobserve(el);
  },
};

onBeforeUnmount(() => {
  window.removeEventListener("resize", ajustarEnResize);
  cancelAnimationFrame(frameAjuste);
  lazyImageObserver?.disconnect();
  lazyImageObserver = undefined;
});

const filteredAlumnos = computed(() => {
  const query = (props.query ?? "").trim().toLocaleLowerCase();
  const materiaSeleccionada = materiaSeleccionadaNormalizada.value;

  return alumnos.value.filter((alumno) => {
    const nombreMatch = alumno.nombreNormalizado.includes(query);
    const materiaMatch =
      !materiaSeleccionada ||
      alumno.materias.some((materia) =>
        materia.nombreNormalizado.startsWith(`${materiaSeleccionada} -`)
      );

    return nombreMatch && materiaMatch;
  }).map((alumno) => ({
    ...alumno,
    materiasVisibles: materiaSeleccionada
      ? alumno.materias.filter((materia) =>
          materia.nombreNormalizado.startsWith(`${materiaSeleccionada} -`)
        )
      : alumno.materias,
  }));
});

watch(filteredAlumnos, () => nextTick(ajustarAnchoDiv), { flush: "post" });

//wheel
//const scrollDiv = ref(null);

const scrollDivThumbs = ref(null);
const scrollDivNombres = ref(null);

const ajustarAnchoDiv = () => {
  const contenedor = scrollDivThumbs.value;
  const lista = scrollDivNombres.value;
  if (!contenedor || !lista) return;

  if (!mostrarImg.value) {
    lista.style.width = "";
    return;
  }

  lista.style.width = "";
  const anchoContenedor = contenedor.clientWidth;
  const anchoContenido = Array.from(lista.children).reduce(
    (total, alumno) => total + alumno.getBoundingClientRect().width,
    0
  );

  if (anchoContenido <= anchoContenedor) {
    lista.style.width = "100%";
    return;
  }

  const factorAncho =
    sliderValue.value < 20
      ? sliderValue.value / 12
      : sliderValue.value < 30
        ? sliderValue.value / 10
        : sliderValue.value < 45
          ? sliderValue.value / 9
          : sliderValue.value < 55
            ? sliderValue.value / 7.4
            : sliderValue.value < 65
              ? sliderValue.value / 7
              : sliderValue.value < 75
                ? sliderValue.value / 5.5
                : sliderValue.value / 4.55;

  lista.style.width = `${anchoContenedor * factorAncho}px`;
};

const ajustarEnResize = () => requestAnimationFrame(ajustarAnchoDiv);
onMounted(() => window.addEventListener("resize", ajustarEnResize));

watch(mostrarImg, () => nextTick(ajustarAnchoDiv), { flush: "post" });

const handleScroll = (event) => {
  const container = mostrarImg.value
    ? scrollDivThumbs.value
    : scrollDivNombres.value;
  if (!container) return;

  const toLeft = event.deltaY < 0 && container.scrollLeft > 0;
  const toRight =
    event.deltaY > 0 &&
    container.scrollLeft < container.scrollWidth - container.clientWidth;

  if (toLeft || toRight) {
    event.preventDefault();
    container.scrollLeft += event.deltaY;
  }
};

//
const mostrarImagenes = () => {
  mostrarImg.value = !mostrarImg.value;
  nextTick(ajustarAnchoDiv);
};

</script>

<style scoped lang="scss">
#contenedorListado {
  #alumnos {
    display: flex;
    flex-direction: column;
    align-content: flex-start;
    flex-wrap: wrap;
    height: 80vh; /* 5 items x 50px = 250px*/
    line-height: 1;
    // overflow-x: scroll;
    // overflow-y: hidden;
    overflow: hidden;
    column-gap: 30px;
    padding-left: 0.5rem;

    li {
      min-width: 200px;
      text-transform: capitalize;
      //display: flex;
      align-items: flex-start;

      a small {
        display: block; /* Por defecto, muestra el elemento small */
      }
      a img {
        display: none; /* Por defecto, oculta las imágenes */
      }
      &:hover {
        text-decoration: underline;
        text-underline-offset: 3px;
        text-decoration-thickness: 2px;
        //padding-bottom: 0.2rem;
        opacity: 1;
      }
    }
  }

  &.showing-images {
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
    width: 67vw;
    max-width: 67vw;
    height: 77vh;

    &::-webkit-scrollbar {
      display: none;
    }

    #alumnos {
      overflow: visible;
      flex-direction: unset;
      display: flex;
      flex-wrap: wrap;
      column-gap: 0;

      li {
        min-width: unset !important;
        width: unset !important;
        flex: 0 0 auto;
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        margin-bottom: 30px;

        a {
          display: flex;
          flex-direction: row;

          div {
            background: rgb(27, 27, 27);
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 30px;
            max-width: 400px;
            min-width: clamp(80px, 8vw, 120px);
            overflow: hidden;

            &.loaded {
              min-width: 0;
            }

            &.video-frame {
              min-width: 0;
              background: #dadada;

              svg {
                width: 40%;
                height: 40%;
                overflow: visible;

                circle,
                path {
                  fill: none;
                  stroke: rgb(65, 65, 65);
                  stroke-width: 2;
                  stroke-linejoin: round;
                }
              }
            }
          }
          div:last-child {
          }
          small {
            display: none; /* Oculta nombres */
          }

          img {
            display: block;
            border: 1px solid rgb(212, 212, 212);
            max-width: 100%;
          }
        }
      }
    }
  }
}

#visualizador {
  display: flex;
  .active {
    svg {
      opacity: 1;
    }
  }

  svg {
    opacity: 0.3;
  }
}
</style>
