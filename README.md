# muestra-alumnos-2026
Imágenes 2023/2024/2025 están subidas al drive de microsoft
[todo: agregar imgs 2026]

## Recommended IDE Setup
[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur) + [TypeScript Vue Plugin (Volar)](https://marketplace.visualstudio.com/items?itemName=Vue.vscode-typescript-vue-plugin).

## Customize configuration

See [Vite Configuration Reference](https://vitejs.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Compile and Minify for Production

```sh
npm run build
```


## data
En modo thumbnails, el CSS define esto:

- #contenedorListado.showing-images: ancho 67vw y alto 77vh.
- #alumnos: se distribuye con flex-wrap: wrap y alto 80vh.
- Cada contenedor de imagen: ancho máximo 400px y mínimo entre 180px y 240px, según el viewport. Al cargar la imagen, la clase .loaded elimina ese mínimo.
- La altura mínima del contenedor y la altura de la imagen se fijan desde el template según el slider: sliderValue × 3 píxeles.