/**
 * Próxima coleção.
 * `opensAt`: data ISO (ex.: "2027-03-21T21:00:00-03:00"). `null` = data a anunciar
 * — a contagem regressiva fica em espera até a data ser definida.
 */
export const nextDrop = {
  code: "02",
  opensAt: null as string | null,
  pendingLabel: "Data a anunciar",
};
