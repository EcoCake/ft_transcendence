all : up

up :
	@docker compose -f ./docker-compose.yml up

test-api :
	@./scripts/test-api.sh

clean :
	@docker compose -f ./docker-compose.yml down

fclean :
	@docker compose -f ./docker-compose.yml down -v
	@docker system prune -af --volumes

re : fclean up