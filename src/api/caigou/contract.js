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
