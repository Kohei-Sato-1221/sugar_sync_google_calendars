# 2つ目以降のプロジェクトは ws・consts・user（clasp login --user で登録した名前）で切り替える
# 例: make deploy ws=workspace_private consts=files/consts_private.js user=private
ws ?= workspace
consts ?= files/consts.js
user ?= default

help: ## print this message
	@echo ""
	@echo "Command list:"
	@printf "\033[36m%-35s\033[0m %s\n" "[Sub command]" "[Description]"
	@grep -E '^[/a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | perl -pe 's%^([/a-zA-Z_-]+):.*?(##)%$$1 $$2%' | awk -F " *?## *?" '{printf "\033[36m%-35s\033[0m %s\n", $$3 ? $$3 : $$1, $$2}'
	@echo ""


prepare: ## prepare for local development environment
	npm i @google/clasp -g  

login: ## login to google for clasp
	clasp login

clone: ## clone google apps script project  ## clone id={script_id} [ws={dir}] [user={name}]
	mkdir -p $(ws)
	rm -rf $(ws)/*.js
	rm -rf $(ws)/*.gs
	rm -rf $(ws)/*.json
	rm -rf $(ws)/.clasp.json
	cd $(ws) && clasp --user $(user) clone ${id}

deploy: ## deploy google apps script project  ## deploy [ws={dir}] [consts={file}] [user={name}]
	cp files/libs.js $(ws)/libs.js
	cp $(consts) $(ws)/consts.js
	cp files/main.js $(ws)/main.js
	cp files/processSourceEvents.js $(ws)/processSourceEvents.js
	cp files/deleteOrphanedEvents.js $(ws)/deleteOrphanedEvents.js
	cd $(ws) && clasp --user $(user) push