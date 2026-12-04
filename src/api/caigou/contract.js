import request from '@/utils/request'

export function listContract(query) {
  return request({
    url: '/caigou/contract/list',
    method: 'get',
    params: query
  })
}

export function getContract(id) {
  return request({
    url: '/caigou/contract/' + id,
    method: 'get'
  })
}

export function addContract(data) {
  return request({
    url: '/caigou/contract',
    method: 'post',
    data: data
  })
}

export function updateContract(data) {
  return request({
    url: '/caigou/contract',
    method: 'put',
    data: data
  })
}

export function submitContract(ids) {
  return request({
    url: '/caigou/contract/submit',
    method: 'put',
    data: { ids: Array.isArray(ids) ? ids : [ids] }
  })
}

export function auditContract(ids) {
  return request({
    url: '/caigou/contract/audit',
    method: 'put',
    data: { ids: Array.isArray(ids) ? ids : [ids] }
  })
}

export function delContract(ids) {
  return request({
    url: '/caigou/contract/' + ids,
    method: 'delete'
  })
}

/** 保存合同 PDF 路径（文件本体先走 /common/upload） */
export function uploadContractPdf(data) {
  return request({
    url: '/caigou/contract/pdf',
    method: 'put',
    data
  })
}

/** 删除合同单个 PDF 附件 */
export function removeContractPdf(data) {
  return request({
    url: '/caigou/contract/pdf',
    method: 'delete',
    data
  })
}

/** 合同报表明细 */
export function listContractReportDetail(query) {
  return request({
    url: '/caigou/contract/report/detail',
    method: 'get',
    params: query
  })
}

/** 合同报表汇总 */
export function listContractReportSummary(query) {
  return request({
    url: '/caigou/contract/report/summary',
    method: 'get',
    params: query
  })
}
