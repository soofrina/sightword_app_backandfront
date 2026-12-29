# syntax=docker/dockerfile:1

FROM node:lts-alpine@sha256:2c405ed42fc0fd6aacbe5730042640450e5ec030bada7617beac88f742b6997b
WORKDIR /app

# Install every dependency (the Nest CLI needed for the build is a devDependency).
COPY ["package.json", "yarn.lock", "./"]
RUN yarn install --frozen-lockfile --ignore-scripts --ignore-engines --production=false

# Build the app into dist/.
COPY . .
RUN yarn build

ENV NODE_ENV=production
# Render (and most hosts) set PORT; the app listens on it.
EXPOSE 8080
# Run database migrations, then start the API. If migrations fail, the app does not start.
CMD ["sh", "-c", "yarn migrate && yarn start:prod"]
