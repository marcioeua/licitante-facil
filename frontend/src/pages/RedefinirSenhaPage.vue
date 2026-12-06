<template>
  <q-layout>
    <q-page-container>
      <q-page class="flex flex-center q-pa-md" style="background: linear-gradient(135deg, #1d4ed8 0%, #0f766e 100%)">
        <q-card class="lf-card" style="width: 100%; max-width: 400px">
          <q-card-section class="text-center q-pt-lg">
            <img src="/favicon.svg" alt="" width="48" height="48" />
            <div class="text-h5 text-weight-bold q-mt-sm">Criar senha nova</div>
            <div class="text-grey-7">Escolha uma senha que você vá lembrar (mínimo de 8 caracteres).</div>
          </q-card-section>
          <div v-if="!token" class="q-pa-lg text-center">
            <div class="text-body1 q-mb-md">Este link está incompleto. Peça um novo na tela de entrar, em "Esqueci minha senha".</div>
            <q-btn unelevated no-caps color="primary" label="Ir para a tela de entrar" :to="{ name: 'login' }" />
          </div>
          <q-form v-else class="q-pa-lg q-gutter-md" @submit="salvar">
            <q-input v-model="senha" label="Senha nova" :type="ver ? 'text' : 'password'" outlined autocomplete="new-password" autofocus
              :rules="[(v) => v?.length >= 8 || 'Use pelo menos 8 caracteres']">
              <template #append><q-icon :name="ver ? 'visibility_off' : 'visibility'" class="cursor-pointer" @click="ver = !ver" /></template>
            </q-input>
            <q-input v-model="confirma" label="Repita a senha nova" :type="ver ? 'text' : 'password'" outlined autocomplete="new-password"
              :rules="[(v) => v === senha || 'As senhas não são iguais']" />
            <q-btn type="submit" color="primary" unelevated no-caps size="lg" class="full-width" label="Salvar e entrar" :loading="salvando" />
            <div class="text-center"><q-btn flat dense no-caps color="primary" label="Voltar para a tela de entrar" :to="{ name: 'login' }" /></div>
          </q-form>
        </q-card>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { api } from 'boot/axios';
import { useAuth } from 'stores/auth';

const $q = useQuasar();
const route = useRoute();
const router = useRouter();
const auth = useAuth();
const token = String(route.query.t ?? '');
const senha = ref('');
const confirma = ref('');
const ver = ref(false);
const salvando = ref(false);

async function salvar() {
  salvando.value = true;
  try {
    auth.usuario = (await api.post('/auth/redefinir', { token, senha: senha.value })).data;
    auth.carregado = true;
    $q.notify({ type: 'positive', message: 'Senha nova salva. Você já está dentro do sistema.' });
    router.replace({ name: 'inicio' });
  } finally {
    salvando.value = false;
  }
}
</script>
