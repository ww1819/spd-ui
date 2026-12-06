import request from '@/utils/request'

/** 出库按科室汇总报表 */
export function summaryByDept(query) {
  return request({
    url: '/datacenter/hospitalOutbound/summaryByDept',
    method: 'get',
    params: query
  })
}

/** 出库按财务分类汇总报表 */
export function summaryByFinance(query) {
  return request({
    url: '/datacenter/hospitalOutbound/summaryByFinance',
    method: 'get',
    params: query
  })
}

/** 出库按库房分类汇总报表 */
export function summaryByWarehouseCategory(query) {
  return request({
    url: '/datacenter/hospitalOutbound/summaryByWarehouseCategory',
    method: 'get',
    params: query
  })
}

/** 出库明细报表 */
export function outboundDetail(query) {
  return request({
    url: '/datacenter/hospitalOutbound/outboundDetail',
    method: 'get',
    params: query
  })
}

/** 科室领用排名 */
export function deptConsumeRank(query) {
  return request({
    url: '/datacenter/hospitalOutbound/deptConsumeRank',
    method: 'get',
    params: query
  })
}
