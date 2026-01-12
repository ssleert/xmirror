.PHONY: run lint format clean

bundle = deno bundle --minify --platform browser --outdir ./dist

run: dist
	@while true; do \
		deno run \
			--allow-net=0.0.0.0:8000 \
			--allow-read=./certs/ \
			--allow-read=./dist/ \
			--unstable-kv \
			serve.ts; \
	done

dist: ./public/*
	rm -rf dist
	$(bundle) $<

lint:
	deno check **/*.ts
	deno lint **/*.ts

format:
	deno fmt **/*.ts public/**/*.ts

clean:
	rm -rf dist/
