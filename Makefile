BOOTSTRAP_PYTHON ?= python3
PYTHON ?= build/env/bin/python
PORT ?= 8000
CONFIG ?= example/atlas.yml
NOTES_DIR ?= $(patsubst %/,%,$(dir $(CONFIG)))

.DEFAULT_GOAL := help

.PHONY: help all setup fetch build serve dev clean

help:
	@echo "Targets:"
	@echo "  setup    create venv and install dependencies"
	@echo "  fetch    fetch TravellerMap data using CONFIG=$(CONFIG)"
	@echo "  build    build static site using CONFIG=$(CONFIG)"
	@echo "  serve    serve build/site on PORT=$(PORT)"
	@echo "  dev      build, serve, and rebuild on note/config changes"
	@echo "  clean    remove build/"
	@echo ""
	@echo "Variables:"
	@echo "  CONFIG=$(CONFIG)"
	@echo "  NOTES_DIR=$(NOTES_DIR)"
	@echo "  PORT=$(PORT)"
	@echo "  PYTHON=$(PYTHON)"

all: build

setup:
	$(BOOTSTRAP_PYTHON) -m venv build/env
	$(PYTHON) -m pip install -r requirements.txt

fetch:
	$(PYTHON) ./scripts/fetch_travellermap.py $(CONFIG)

build:
	$(PYTHON) ./scripts/build_site.py $(CONFIG) $(NOTES_DIR)

serve:
	$(PYTHON) -m http.server $(PORT) -d build/site

dev: build
	$(PYTHON) -m http.server $(PORT) -d build/site & \
	server_pid=$$!; \
	cleanup() { kill $$server_pid 2>/dev/null || true; }; \
	trap cleanup EXIT INT TERM; \
	sleep 1; \
	kill -0 $$server_pid 2>/dev/null || exit 1; \
	$(PYTHON) -m watchdog.watchmedo shell-command \
		--patterns="*.md;*.yml;*.yaml" \
		--recursive \
		--wait \
		--command='$(MAKE) CONFIG=$(CONFIG) build' \
		$(NOTES_DIR)

clean:
	rm -rf build
