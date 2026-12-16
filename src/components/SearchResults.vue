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
            path: `/alumno/${alumno.Nombre.toLowerCase()}-${alumno.Apellido.toLowerCase()}`,
            query: { anio: Number(anio) },
          }"
        >
          <small>{{ alumno.Nombre }} {{ alumno.Apellido }} </small>

          <template v-if="mostrarImg">
            <div
              class="thumbnail-frame"
              v-for="materia in alumno.materiasVisibles"
              :key="materia.nombre"
              :style="{ minHeight: `${sliderValue * 3}px` }"
            >
              <img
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
import { computed, ref, watch, nextTick, onBeforeUnmount } from "vue";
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

watch(sliderValue, (newSliderValue) => {
  cancelAnimationFrame(frameAjuste);
  frameAjuste = requestAnimationFrame(() => {
    ajustarAnchoDiv(mostrarImg.value, newSliderValue);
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

//wheel
//const scrollDiv = ref(null);

const scrollDivThumbs = ref(null);
const scrollDivNombres = ref(null);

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
const ajustarAnchoDiv = (mostrar, sliderValue) => {
  const divAlumnos = scrollDivNombres.value;

  if (divAlumnos) {
    divAlumnos.style.width = "";

    if (mostrar) {
      if (sliderValue < 20) {
        divAlumnos.style.width = `${(divAlumnos.clientWidth * sliderValue) / 12}px`;
      } else if (sliderValue < 30) {
        divAlumnos.style.width = `${(divAlumnos.clientWidth * sliderValue) / 10}px`;
      } else if (sliderValue < 45) {
        divAlumnos.style.width = `${(divAlumnos.clientWidth * sliderValue) / 9}px`;
      } else if (sliderValue < 55) {
        divAlumnos.style.width = `${(divAlumnos.clientWidth * sliderValue) / 7.4}px`;
      } else if (sliderValue < 65) {
        divAlumnos.style.width = `${(divAlumnos.clientWidth * sliderValue) / 7}px`;
      } else if (sliderValue < 75) {
        divAlumnos.style.width = `${(divAlumnos.clientWidth * sliderValue) / 5.5}px`;
      } else {
        divAlumnos.style.width = `${divAlumnos.clientWidth * (sliderValue / 4.55)}px`;
      }
    }
  }
};

const mostrarImagenes = () => {
  mostrarImg.value = !mostrarImg.value;
  nextTick(() => ajustarAnchoDiv(mostrarImg.value, sliderValue.value));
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
    overflow-y: hidden;
    width: 67vw;
    height: 77vh;

    #alumnos {
      flex-direction: unset;
      display: flex;
      flex-wrap: wrap;
      column-gap: 0;
      // width: 1000vw;

      li {
        min-width: unset !important;
        width: unset !important;
        display: flex;
        flex-direction: row;
        flex-wrap: wrap;
        margin-bottom: 30px;

        a {
          display: flex;
          flex-direction: row;

          div {
            background: rgb(27, 27, 27);
            margin-right: 30px;
            max-width: 400px;
            min-width: clamp(80px, 8vw, 120px);
            overflow: hidden;

            &.loaded {
              min-width: 0;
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
