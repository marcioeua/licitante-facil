import { defineRouter } from '#q-app/wrappers';
import { createRouter, createWebHashHistory } from 'vue-router';
import routes from './routes';
import { useAuth } from 'stores/auth';

const TITULOS = {
  inicio: 'Início', oportunidades: 'Oportunidades', oportunidade: 'Licitação', fornecedores: 'Fornecedores',
  calculadora: 'Calculadora de preço', desertas: 'Licitações desertas', itens: 'Busca por item',
  negocios: 'Meus negócios', negocio: 'Negócio', disputa: 'Sala de disputa', agenda: 'Agenda', documentos: 'Documentos',
  alertas: 'Alertas', empresas: 'Empresas', pagometro: 'Termômetro de Pagamento', historico: 'Histórico de compras',
  mercado: 'Análise de mercado', 'analise-empresas': 'Análise de empresas', agentes: 'Agentes', chat: 'Busca no Chat', assistente: 'Assistente IA',
  juridico: 'Peças jurídicas', 'uso-ia': 'Uso da IA', salas: 'Sala de disputa', orgaos: 'Órgãos', orgao: 'Órgão',
  'como-usar': 'Como usar', login: 'Entrar',
};

export default defineRouter(() => {
  const router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,
    history: createWebHashHistory(),
  });
  router.beforeEach(async (to) => {
    const auth = useAuth();
    await auth.carregar();
    if (!to.meta.publica && !auth.usuario) return { name: 'login', query: { volta: to.fullPath } };
    if (to.meta.publica && auth.usuario) return { name: 'inicio' };
  });
  // Nome da página na aba do navegador (ajuda quem trabalha com várias abas abertas).
  router.afterEach((to) => {
    if (typeof document === 'undefined') return;
    const t = TITULOS[to.name];
    document.title = t ? `${t} · Busca Pregão IA` : 'Busca Pregão IA';
  });
  return router;
});
