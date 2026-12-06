import request from '@/utils/request'

/** 采购汇总报表（按供应商） */
export function summaryBySupplier(query) {
  return request({
    url: '/datacenter/hospitalInbound/summaryBySupplier',
    method: 'get',
    params: query
  })
}

/** 采购明细报表 */
export function purchaseDetail(query) {
  return request({
    url: '/datacenter/hospitalInbound/purchaseDetail',
    method: 'get',
    params: query
  })
}

/** 采购汇总报表（按产品） */
export function summaryByMaterial(query) {
  return request({
    url: '/datacenter/hospitalInbound/summaryByMaterial',
    method: 'get',
    params: query
  })
}

/** 产品采购排名 */
export function productPurchaseRank(query) {
  return request({
    url: '/datacenter/hospitalInbound/productPurchaseRank',
    method: 'get',
    params: query
  })
}
