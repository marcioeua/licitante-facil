<template>
  <q-page padding :style="selecionando ? 'padding-bottom: 96px' : ''">
    <div class="row items-center q-mb-md q-gutter-sm">
      <div class="text-h5 text-weight-bold col-12 col-sm">Meus negócios</div>
      <q-toggle v-model="arquivados" label="Arquivados" />
      <q-btn v-if="!selecionando" outline no-caps color="primary" icon="checklist" label="Selecionar para excluir" :disable="!total" @click="selecionando = true" />
      <q-btn v-else flat no-caps color="grey-8" icon="close" label="Cancelar seleção" @click="sairSelecao" />
      <q-btn unelevated no-caps color="primary" icon="add" label="Negócio manual" @click="novoManual" />
    </div>
    <div v-if="!selecionando" class="text-body2 text-grey-7 q-mb-md">Arraste os cartões entre as colunas para mudar a etapa.</div>
    <div v-else class="text-body2 text-grey-8 q-mb-md">
      Toque nos cartões para marcar os que quer excluir. Use a caixinha no topo de cada coluna para marcar a coluna inteira.
      <q-btn flat dense no-caps color="primary" :label="todosMarcados ? 'Desmarcar todos' : 'Marcar todos'" @click="marcarTodos(!todosMarcados)" />
    </div>

    <div class="row no-wrap q-gutter-md scroll" style="overflow-x: auto; padding-bottom: 8px">
      <div v-for="e in ETAPAS" :key="e.valor" class="col-auto" style="width: 290px">
        <q-card flat bordered class="lf-card bg-grey-2 full-height">
          <q-card-section class="row items-center q-py-sm">
            <q-checkbox v-if="selecionando" dense class="q-mr-xs" :model-value="estadoColuna(e.valor)" :disable="!colunas[e.valor].length"
              @update:model-value="(v) => marcarColuna(e.valor, v)" />
            <q-icon :name="e.icone" :color="e.cor" size="20px" class="q-mr-xs" />
            <div class="text-subtitle2 col">{{ e.nome }}</div>
            <q-badge :color="e.cor" :label="colunas[e.valor].length" />
          </q-card-section>
          <draggable v-model="colunas[e.valor]" item-key="id" group="negocios" class="q-px-sm q-pb-sm q-gutter-y-sm"
            style="min-height: 120px" :animation="150" :disabled="selecionando" @change="(ev) => mudou(e.valor, ev)">
            <template #item="{ element: n }">
              <q-card flat bordered class="lf-card cursor-pointer bg-white" :class="{ marcado: selecionando && marcados.has(n.id) }" @click="tocar(n)">
                <q-card-section class="q-pa-sm">
                  <div class="row no-wrap items-start">
                    <q-checkbox v-if="selecionando" dense class="q-mr-xs" :model-value="marcados.has(n.id)" @update:model-value="tocar(n)" @click.stop />
                    <div class="text-body2 text-weight-medium col ellipsis-3">{{ n.titulo }}</div>
                    <q-icon v-if="n.favorito" name="star" color="amber" size="18px" />
                    <q-badge v-if="n.origem === 'prospector'" color="blue-1" text-color="primary" class="q-ml-xs" :label="`IA ${n.pontuacao ?? ''}`"><q-tooltip>Adicionada pelo Agente Prospector (nota {{ n.pontuacao }})</q-tooltip></q-badge>
                  </div>
                  <div class="text-caption text-grey-7 ellipsis">{{ n.orgao_nome || n.empresa_nome || 'Negócio manual' }}<span v-if="n.uf"> · {{ n.uf }}</span></div>
                  <div class="row items-center q-mt-xs text-caption q-gutter-x-sm">
                    <span v-if="n.data_disputa"><q-icon name="event" /> {{ dataHora(n.data_disputa) }}</span>
                    <span v-if="n.valor_estimado"><q-icon name="payments" /> {{ brl(n.valor_estimado) }}</span>
                  </div>
                  <q-linear-progress v-if="n.checklist_total" :value="n.checklist_feitos / n.checklist_total" color="positive" class="q-mt-xs" rounded />
                  <div v-if="n.responsavel" class="text-caption text-grey-8 q-mt-xs"><q-icon name="person" /> {{ n.responsavel }}</div>
                </q-card-section>
              </q-card>
            </template>
          </draggable>
        </q-card>
      </div>
    </div>

    <!-- Barra de ação da seleção -->
    <q-page-sticky v-if="selecionando" position="bottom-left" :offset="[16, 16]">
      <q-card class="lf-card shadow-6 row items-center no-wrap q-pa-sm barra-sel">
        <div class="text-body2 text-weight-medium q-px-sm text-no-wrap">{{ marcados.size }} marcado(s)</div>
        <q-btn unelevated no-caps color="negative" icon="delete" label="Excluir" :disable="!marcados.size" :loading="excluindo" @click="excluir" />
      </q-card>
    </q-page-sticky>
  </q-page>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useQuasar } from 'quasar';
import { useRouter } from 'vue-router';
import draggable from 'vuedraggable';
import { api } from 'boot/axios';
import { ETAPAS, brl, dataHora } from 'src/format';

const $q = useQuasar();
const router = useRouter();
const arquivados = ref(false);
const colunas = reactive(Object.fromEntries(ETAPAS.map((e) => [e.valor, []])));

const selecionando = ref(false);
const marcados = ref(new Set());
const excluindo = ref(false);
const todos = computed(() => ETAPAS.flatMap((e) => colunas[e.valor]));
const total = computed(() => todos.value.length);
const todosMarcados = computed(() => total.value > 0 && todos.value.every((n) => marcados.value.has(n.id)));

function definir(ids, marcar) {
  const novo = new Set(marcados.value);
  ids.forEach((id) => (marcar ? novo.add(id) : novo.delete(id)));
  marcados.value = novo;
}
function tocar(n) {
  if (!selecionando.value) return router.push({ name: 'negocio', params: { id: n.id } });
  definir([n.id], !marcados.value.has(n.id));
}
/** true = coluna toda marcada, false = nenhum, null = parte (caixinha "meio marcada"). */
function estadoColuna(etapa) {
  const lista = colunas[etapa];
  const n = lista.filter((x) => marcados.value.has(x.id)).length;
  return n === 0 ? false : n === lista.length ? true : null;
}
function marcarColuna(etapa, v) { definir(colunas[etapa].map((n) => n.id), v !== false); }
function marcarTodos(v) { definir(todos.value.map((n) => n.id), v); }
function sairSelecao() { selecionando.value = false; marcados.value = new Set(); }

function excluir() {
  const ids = [...marcados.value];
  if (!ids.length) return;
  $q.dialog({
    title: 'Excluir negócios',
    message: `Excluir ${ids.length} negócio(s) de Meus negócios? As anotações, o checklist e os documentos ligados a eles também serão apagados. Isso não pode ser desfeito. (A licitação continua existindo em Oportunidades.)`,
    cancel: { flat: true, noCaps: true, label: 'Cancelar' },
    ok: { unelevated: true, noCaps: true, color: 'negative', label: `Excluir ${ids.length}` },
    persistent: true,
  }).onOk(async () => {
    excluindo.value = true;
    try {
      const { data } = await api.post('/negocios/excluir', { ids });
      $q.notify({ type: 'positive', message: `${data.excluidos} negócio(s) excluído(s).` });
      sairSelecao();
      await carregar();
    } finally {
      excluindo.value = false;
    }
  });
}

async function carregar() {
  const lista = (await api.get('/negocios', { params: { arquivados: arquivados.value } })).data;
  for (const e of ETAPAS) colunas[e.valor] = lista.filter((n) => n.etapa === e.valor);
}

async function mudou(etapaValor, ev) {
  if (!ev.added && !ev.moved) return;
  const itens = colunas[etapaValor].map((n, posicao) => ({ id: n.id, etapa: etapaValor, posicao }));
  colunas[etapaValor].forEach((n) => (n.etapa = etapaValor));
  await api.post('/negocios/reordenar', itens);
}

function novoManual() {
  $q.dialog({ title: 'Novo negócio', message: 'Título (ex.: Pregão 12/2026 - Prefeitura de X)', prompt: { model: '', type: 'text' }, cancel: true })
    .onOk(async (titulo) => {
      if (!titulo?.trim()) return;
      const { data } = await api.post('/negocios', { titulo: titulo.trim() });
      router.push({ name: 'negocio', params: { id: data.id } });
    });
}

watch(arquivados, () => { sairSelecao(); carregar(); });
onMounted(carregar);
</script>

<style scoped>
.marcado { outline: 2px solid var(--q-negative); }
.barra-sel { max-width: calc(100vw - 110px); }
</style>
