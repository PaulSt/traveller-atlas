# Traveller Atlas

A tiny static-site generator for a Traveller campaign atlas. It fetches world data from Traveller Map, combines it with local Markdown notes, and builds an interactive map suitable for GitHub Pages.

## Quick start

```sh
make setup
make fetch
make build
make serve
```

The example campaign lives in `example/`. Edit `example/atlas.yml` and add Markdown notes next to it.

## License

Code in this repository is licensed under the MIT License. Traveller is owned by Mongoose Publishing. World data is fetched from [Traveller Map](https://travellermap.com/). This project is an unofficial, non-commercial fan tool and is not endorsed by Mongoose Publishing or Traveller Map.
