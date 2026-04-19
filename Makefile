.ONESHELL:
SHELL = /bin/bash

.PHONY: start
start:
	cd esphome && \
	docker run \
		--name local-pill-dispenser  \
		-p 6053:6052  \
		-v "${PWD}/esphome":/config \
		-v "${PWD}/cache/":/cache \
		--rm  \
		-it \
		--add-host=pill-dispenser:192.168.2.173 \
		--add-host=ams5600-tester:192.168.2.154 \
		ghcr.io/esphome/esphome:2026.3.0-dev20260304 \
		dashboard /config

.PHONY: webserver-server
webserver-server:
	cd webapp && \
	bun run dev

.PHONY: compile-upload-pill-dispenser
compile-upload-pill-dispenser:
	docker exec -it local-pill-dispenser bash -c \
    		"esphome --dashboard run /config/pill-dispenser.yaml --device 192.168.2.173 --no-logs" \
    		2>&1 | perl -pe 's/\\033\[[0-9;]*[a-zA-Z]//g'

.PHONY: compile-pill-dispenser
compile-pill-dispenser:
	docker exec -it local-pill-dispenser bash -c "esphome -q compile /config/pill-dispenser.yaml"
