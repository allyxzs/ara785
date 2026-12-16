.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara785 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara785 demo

grafico:
	./bin/ara785 grafico > assets/grafico.svg

serve:
	./bin/ara785 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara785 grafico > /tmp/ara785-grafico-check.svg
	diff assets/grafico.svg /tmp/ara785-grafico-check.svg
	./bin/ara785 demo > /dev/null
	./bin/ara785 simular exemplo/colmeia.json > /dev/null

clean:
	rm -rf node_modules dist
