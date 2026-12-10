<template>
    <el-dialog :title="title" :visible.sync="open" width="520px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="参数名称" prop="configName">
          <el-input v-model="form.configName" placeholder="请输入参数名称" />
        </el-form-item>
        <el-form-item label="参数键名" prop="configKey">
          <el-input v-model="form.configKey" placeholder="请输入参数键名" />
        </el-form-item>
        <template v-if="form.configKey === 'sys.kefu.info'">
          <el-form-item label="参数键值1" prop="configValue">
            <el-input
              v-model="kefuTechPhone"
              placeholder="0000-00000000"
              maxlength="64"
              clearable
            />
          </el-form-item>
          <el-form-item label="参数键值2">
            <el-input
              v-model="kefuBizPhone"
              placeholder="00000000000"
              maxlength="64"
              clearable
            />
          </el-form-item>
          <el-form-item label="参数键值3">
            <el-input
              v-model="kefuQrUrl"
              placeholder="默认为空；可选填微信客服二维码 PNG 地址"
              maxlength="500"
              clearable
            >
              <el-upload
                slot="append"
                :action="kefuUploadUrl"
                :headers="kefuUploadHeaders"
                :show-file-list="false"
                accept=".png,image/png"
                :before-upload="beforeKefuQrUpload"
                :on-success="onKefuQrUploadSuccess"
              >
                <el-button size="small" type="primary">上传PNG</el-button>
              </el-upload>
            </el-input>
            <div v-if="kefuQrPreview" class="kefu-qr-preview">
              <img :src="kefuQrPreview" alt="二维码预览" />
            </div>
          </el-form-item>
        </template>
        <el-form-item v-else label="参数键值" prop="configValue">
          <el-select
            v-if="form.configKey === 'hc.login.defaultCustomerId'"
            v-model="form.configValue"
            placeholder="请选择耗材登录默认客户（组织机构）"
            clearable
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="item in customerHcOptions"
              :key="item.customerId"
              :label="(item.customerName || '') + (item.customerCode ? '（' + item.customerCode + '）' : '')"
              :value="item.customerId"
            />
          </el-select>
          <el-input
            v-else
            v-model="form.configValue"
            :placeholder="form.configKey === 'sys.index.sidebarLogo' ? '0=隐藏；1=默认；2=aisipute-wide2' : '请输入参数键值'"
          />
        </el-form-item>
        <el-form-item label="系统内置" prop="configType">
          <el-radio-group v-model="form.configType">
            <el-radio
              v-for="dict in dict.type.sys_yes_no"
              :key="dict.value"
              :label="dict.value"
            >{{dict.label}}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" placeholder="请输入内容" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" class="spd-btn spd-btn--primary" @click="submitForm">确 定</el-button>
        <el-button class="spd-btn spd-btn--secondary" @click="cancel">取 消</el-button>
      </div>
    </el-dialog>
</template>

<script>
import { getToken } from '@/utils/auth'
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'

export default {
  name: 'ConfigEditDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'Config')],
  dicts: ['sys_yes_no'],
  inheritAttrs: false,
  computed: {
    kefuUploadUrl() {
      return process.env.VUE_APP_BASE_API + '/common/upload'
    },
    kefuUploadHeaders() {
      return { Authorization: 'Bearer ' + getToken() }
    },
    kefuQrPreview() {
      const url = String(this.kefuQrUrl || '').trim()
      if (!url) return ''
      if (/^https?:\/\//i.test(url)) return url
      const base = process.env.VUE_APP_BASE_API || ''
      return url.startsWith('/') ? base + url : base + '/' + url
    }
  },
  methods: {
    beforeKefuQrUpload(file) {
      const name = (file && file.name) || ''
      const okType = file.type === 'image/png' || /\.png$/i.test(name)
      if (!okType) {
        this.$modal.msgError('二维码图片仅支持 PNG 格式')
        return false
      }
      const isLt2M = file.size / 1024 / 1024 < 2
      if (!isLt2M) {
        this.$modal.msgError('二维码图片大小不能超过 2MB')
        return false
      }
      return true
    },
    onKefuQrUploadSuccess(res) {
      if (res && (res.code === 200 || res.code === 0)) {
        const url = res.url || res.fileName || res.msg || ''
        if (!url) {
          this.$modal.msgError('上传成功但未返回图片地址')
          return
        }
        if (!/\.png(\?.*)?$/i.test(String(url).trim())) {
          this.$modal.msgError('返回地址不是 PNG，请重新上传 PNG 图片')
          return
        }
        this.kefuQrUrl = url
        this.$modal.msgSuccess('上传成功')
      } else {
        this.$modal.msgError((res && res.msg) || '上传失败')
      }
    }
  }
}
</script>

<style scoped>
.kefu-qr-preview {
  margin-top: 8px;
}
.kefu-qr-preview img {
  width: 120px;
  height: 120px;
  object-fit: contain;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  background: #fff;
}
</style>
