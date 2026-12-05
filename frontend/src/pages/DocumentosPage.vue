<template>
  <q-page padding style="padding-bottom: 88px">
    <div class="row items-center q-mb-md q-gutter-sm">
      <div class="text-h5 text-weight-bold col">Documentos</div>
      <q-select v-model="empresaFiltro" :options="filtros.empresas" option-value="id" option-label="razao_social" emit-value map-options
        outlined dense clearable label="Empresa" style="min-width: 220px" @update:model-value="carregar" />
      <q-btn unelevated no-caps color="primary" icon="upload_file" label="Adicionar documento" @click="abrirNovo()" />
    </div>

    <div class="text-body2 text-grey-7 q-mb-sm">
      <q-icon name="notifications_active" color="primary" /> Avisamos quando um documento estiver perto de vencer: <b>30, 15, 7, 3 e 1 dia antes, no dia e se vencer</b>,
      no sino e no Telegram (se conectado em <router-link :to="{ name: 'agentes' }">Agentes</router-link>). Para isso, preencha a <b>validade</b> de cada documento.
    </div>
    <q-table flat bordered class="lf-card" :rows="docs" :columns="colunas" row-key="id" :pagination="{ rowsPerPage: 25 }" :grid="$q.screen.lt.md"
      no-data-label="Nenhum documento. Adicione certidões, contrato social e atestados para não perder prazos.">
      <!-- Celular: um cartão por documento, com validade, situação e botões à vista. -->
      <template #item="p">
        <div class="col-12 q-pa-xs">
          <q-card flat bordered>
            <q-card-section class="q-pb-xs">
              <div class="row items-start no-wrap">
                <div class="col">
                  <div class="text-weight-bold">{{ p.row.nome }}</div>
                  <div class="text-caption text-grey-7">{{ tipoDoc(p.row) }}<span v-if="p.row.empresa_nome"> · {{ p.row.empresa_nome }}</span></div>
                </div>
                <q-badge :color="status[p.row.status].cor" :label="status[p.row.status].nome" />
              </div>
              <div class="text-body2 q-mt-xs">Validade: <b>{{ p.row.validade ? data(p.row.validade) : '—' }}</b></div>
            </q-card-section>
            <q-card-actions class="q-pt-none">
              <q-btn v-if="emitir(p.row)" unelevated no-caps dense size="md" padding="4px 12px"
                :color="p.row.status === 'vencido' || p.row.status === 'vencendo' ? 'primary' : 'grey-3'"
                :text-color="p.row.status === 'vencido' || p.row.status === 'vencendo' ? 'white' : 'grey-9'"
                icon="open_in_new" :label="`Emitir nova (${emitir(p.row).site})`" :href="emitir(p.row).url" target="_blank" rel="noopener" />
              <q-space />
              <q-btn v-if="p.row.arquivo_nome" flat round dense icon="download" :href="`/api/documentos/${p.row.id}/arquivo`" aria-label="Baixar" />
              <q-btn flat round dense icon="edit" aria-label="Editar" @click="editar(p.row)" />
              <q-btn flat round dense icon="delete" color="negative" aria-label="Apagar" @click="remover(p.row)" />
            </q-card-actions>
          </q-card>
        </div>
      </template>
      <template #body-cell-status="p">
        <q-td :props="p"><q-badge :color="status[p.value].cor" :label="status[p.value].nome" /></q-td>
      </template>
      <template #body-cell-acoes="p">
        <q-td :props="p" class="text-right">
          <q-btn v-if="emitir(p.row)" flat dense no-caps :color="p.row.status === 'vencido' || p.row.status === 'vencendo' ? 'primary' : 'grey-7'"
            icon="open_in_new" :label="$q.screen.gt.xs ? 'Emitir nova' : ''" :href="emitir(p.row).url" target="_blank" rel="noopener">
            <q-tooltip>Emitir de graça no site oficial: {{ emitir(p.row).site }}</q-tooltip>
          </q-btn>
          <q-btn v-if="p.row.arquivo_nome" flat round dense icon="download" :href="`/api/documentos/${p.row.id}/arquivo`" />
          <q-btn flat round dense icon="edit" @click="editar(p.row)" />
          <q-btn flat round dense icon="delete" color="negative" @click="remover(p.row)" />
        </q-td>
      </template>
    </q-table>

    <q-dialog v-model="dialogo">
      <q-card style="width: 460px; max-width: 95vw">
        <q-card-section class="text-h6">{{ form.id ? 'Editar documento' : 'Novo documento' }}</q-card-section>
        <q-form @submit="salvar">
          <q-card-section class="q-gutter-md">
            <q-file v-if="!form.id" v-model="form.arquivo" outlined label="Arquivo (PDF, imagem, DOC...)" max-file-size="26214400"
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.odt,.zip" @update:model-value="(f) => { if (f && !form.nome) form.nome = f.name.replace(/\.[^.]+$/, ''); if (f && form.categoria === 'outros') form.categoria = categoriaPeloNome(form.nome) ?? 'outros'; }">
              <template #prepend><q-icon name="attach_file" /></template>
            </q-file>
            <q-input v-model="form.nome" outlined label="Nome" :rules="[(v) => !!v || 'Obrigatório']" />
            <q-select v-model="form.categoria" :options="categorias" emit-value map-options outlined label="Tipo" />
            <div v-if="EMITIR_DOC[form.categoria]" class="text-caption text-grey-7" style="margin-top: 4px">
              <q-icon name="open_in_new" /> Emita de graça no site oficial:
              <a :href="EMITIR_DOC[form.categoria].url" target="_blank" rel="noopener">{{ EMITIR_DOC[form.categoria].site }}</a>
            </div>
            <q-input v-model="form.validade" outlined type="date" label="Validade" stack-label hint="Avisamos quando estiver perto de vencer" />
            <q-select v-model="form.empresa_id" :options="filtros.empresas" option-value="id" option-label="razao_social" emit-value map-options
              outlined clearable label="Empresa" />
          </q-card-section>
          <q-card-actions align="right">
            <q-btn flat no-caps label="Cancelar" v-close-popup />
            <q-btn type="submit" unelevated no-caps color="primary" label="Salvar" :loading="salvando" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useQuasar } from 'quasar';
import { api } from 'boot/axios';
import { useFiltros } from 'stores/filtros';
import { CATEGORIAS_DOC, EMITIR_DOC, categoriaPeloNome, data } from 'src/format';

// Documento cadastrado como "Outros": usa o tipo provável pelo nome (ex.: "CND Fgts" → FGTS).
const categoriaEfetiva = (d) => (d.categoria && d.categoria !== 'outros' ? d.categoria : categoriaPeloNome(d.nome) ?? 'outros');
const emitir = (d) => EMITIR_DOC[categoriaEfetiva(d)];
const tipoDoc = (d) => CATEGORIAS_DOC[categoriaEfetiva(d)] ?? CATEGORIAS_DOC[d.categoria];

const $q = useQuasar();
const filtros = useFiltros();
const docs = ref([]);
const empresaFiltro = ref(null);
const dialogo = ref(false);
const salvando = ref(false);
const form = reactive({});
const categorias = Object.entries(CATEGORIAS_DOC).map(([value, label]) => ({ value, label }));
const status = {
  valido: { nome: 'Válido', cor: 'positive' },
  vencendo: { nome: 'Vence em breve', cor: 'warning' },
  vencido: { nome: 'Vencido', cor: 'negative' },
  sem_validade: { nome: 'Sem validade', cor: 'grey-6' },
};
const colunas = [
  { name: 'nome', label: 'Documento', field: 'nome', align: 'left', sortable: true },
  { name: 'categoria', label: 'Tipo', field: (r) => tipoDoc(r), align: 'left', sortable: true },
  { name: 'empresa', label: 'Empresa', field: 'empresa_nome', align: 'left' },
  { name: 'validade', label: 'Validade', field: 'validade', format: data, sortable: true },
  { name: 'status', label: 'Situação', field: 'status' },
  { name: 'acoes', label: '', field: 'id' },
];

async function carregar() {
  docs.value = (await api.get('/documentos', { params: empresaFiltro.value ? { empresa_id: empresaFiltro.value } : {} })).data;
}
function abrirNovo(categoria = 'outros') {
  Object.keys(form).forEach((k) => delete form[k]);
  Object.assign(form, { nome: CATEGORIAS_DOC[categoria] && categoria !== 'outros' ? CATEGORIAS_DOC[categoria] : '', categoria: CATEGORIAS_DOC[categoria] ? categoria : 'outros', validade: '', empresa_id: empresaFiltro.value, arquivo: null });
  dialogo.value = true;
}
function editar(d) {
  Object.keys(form).forEach((k) => delete form[k]);
  Object.assign(form, { id: d.id, nome: d.nome, categoria: d.categoria, validade: d.validade ?? '', empresa_id: d.empresa_id });
  dialogo.value = true;
}
async function salvar() {
  salvando.value = true;
  try {
    if (form.id) {
      await api.patch(`/documentos/${form.id}`, {
        nome: form.nome, categoria: form.categoria, validade: form.validade || null, empresa_id: form.empresa_id ?? null,
      });
    } else {
      const fd = new FormData();
      fd.append('nome', form.nome);
      fd.append('categoria', form.categoria);
      if (form.validade) fd.append('validade', form.validade);
      if (form.empresa_id) fd.append('empresa_id', form.empresa_id);
      if (form.arquivo) fd.append('arquivo', form.arquivo);
      await api.post('/documentos', fd);
    }
    dialogo.value = false;
    carregar();
  } finally {
    salvando.value = false;
  }
}
function remover(d) {
  $q.dialog({ title: 'Excluir documento', message: `Excluir "${d.nome}"?`, cancel: true, ok: { color: 'negative', label: 'Excluir' } })
    .onOk(async () => {
      await api.delete(`/documentos/${d.id}`);
      carregar();
    });
}
const route = useRoute();
onMounted(async () => {
  await Promise.all([carregar(), filtros.carregarEmpresas()]);
  // Veio do quadro de habilitação: já abre o cadastro com o tipo de documento que falta.
  if (route.query.novo) abrirNovo(String(route.query.novo));
});
</script>
