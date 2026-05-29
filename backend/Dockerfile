FROM node:24.15.0

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY prisma ./prisma
COPY src ./src

RUN npx prisma generate

EXPOSE 4404

CMD ["node", "src/index.js"]
